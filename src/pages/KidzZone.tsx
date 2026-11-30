import { useEffect, useState } from 'react'
import {
  Sparkles,
  Plus,
  Heart,
  MessageCircle,
  Send,
  Image as ImageIcon,
} from 'lucide-react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { Post, PostComment, PostReaction } from '../models/database'

interface PostRow {
  id: number
  author_id: string
  venue_id: number
  type: 'kidz-zone' | 'private-feed'
  target_family_id: string | null
  title: string
  content: string
  image_url: string | null
  created_at: string
  profiles?: { name?: string | null } | null
}

interface ReactionRow {
  id: number
  post_id: number
  user_id: string
  created_at: string
}

interface CommentRow {
  id: number
  post_id: number
  author_id: string
  content: string
  created_at: string
  profiles?: { name?: string | null } | null
}

export default function KidzZone() {
  const { profile } = useUserProfile()
  const canPost = profile.role === 'admin' || profile.role === 'staff'

  const [posts, setPosts] = useState<Post[]>([])
  const [reactionsByPost, setReactionsByPost] = useState<
    Record<number, PostReaction[]>
  >({})
  const [commentsByPost, setCommentsByPost] = useState<
    Record<number, PostComment[]>
  >({})
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({})

  const [showComposer, setShowComposer] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadFeed() {
      const { data: postData, error: postErr } = await supabase
        .from('posts')
        .select('*, profiles:author_id(name)')
        .eq('type', 'kidz-zone')
        .order('created_at', { ascending: false })

      if (cancelled) return

      if (postErr) {
        setError(postErr.message)
        setLoading(false)
        return
      }

      const rows = (postData ?? []) as PostRow[]
      const mappedPosts: Post[] = rows.map((r) => ({
        id: r.id,
        authorId: r.author_id,
        venueId: r.venue_id,
        type: r.type,
        targetFamilyId: r.target_family_id,
        title: r.title,
        content: r.content,
        imageUrl: r.image_url,
        createdAt: r.created_at,
        authorName: r.profiles?.name ?? 'Kaimahi',
      }))
      setPosts(mappedPosts)

      const postIds = mappedPosts.map((p) => p.id)
      if (postIds.length > 0) {
        const [rxRes, cmRes] = await Promise.all([
          supabase.from('post_reactions').select('*').in('post_id', postIds),
          supabase
            .from('post_comments')
            .select('*, profiles:author_id(name)')
            .in('post_id', postIds)
            .order('created_at', { ascending: true }),
        ])

        if (!cancelled) {
          if (!rxRes.error && rxRes.data) {
            const grouped: Record<number, PostReaction[]> = {}
            for (const row of rxRes.data as ReactionRow[]) {
              if (!grouped[row.post_id]) grouped[row.post_id] = []
              grouped[row.post_id].push({
                id: row.id,
                postId: row.post_id,
                userId: row.user_id,
                createdAt: row.created_at,
              })
            }
            setReactionsByPost(grouped)
          }

          if (!cmRes.error && cmRes.data) {
            const groupedComments: Record<number, PostComment[]> = {}
            for (const row of cmRes.data as CommentRow[]) {
              if (!groupedComments[row.post_id])
                groupedComments[row.post_id] = []
              groupedComments[row.post_id].push({
                id: row.id,
                postId: row.post_id,
                authorId: row.author_id,
                content: row.content,
                createdAt: row.created_at,
                authorName: row.profiles?.name ?? 'Whānau',
              })
            }
            setCommentsByPost(groupedComments)
          }
        }
      }

      setError(null)
      setLoading(false)
    }

    void loadFeed()

    return () => {
      cancelled = true
    }
  }, [])

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return

    setSubmitting(true)
    setError(null)

    const { data, error: insErr } = await supabase
      .from('posts')
      .insert({
        author_id: profile.id,
        venue_id: 1,
        type: 'kidz-zone',
        title: title.trim(),
        content: content.trim(),
        image_url: imageUrl.trim() || null,
      })
      .select('*, profiles:author_id(name)')
      .single()

    if (insErr) {
      setError(insErr.message)
    } else if (data) {
      const row = data as PostRow
      const created: Post = {
        id: row.id,
        authorId: row.author_id,
        venueId: row.venue_id,
        type: row.type,
        targetFamilyId: row.target_family_id,
        title: row.title,
        content: row.content,
        imageUrl: row.image_url,
        createdAt: row.created_at,
        authorName: row.profiles?.name ?? profile.name,
      }
      setPosts((prev) => [created, ...prev])
      setTitle('')
      setContent('')
      setImageUrl('')
      setShowComposer(false)
    }

    setSubmitting(false)
  }

  async function handleToggleHeart(postId: number) {
    const currentList = reactionsByPost[postId] ?? []
    const existing = currentList.find((r) => r.userId === profile.id)

    if (existing) {
      const { error: delErr } = await supabase
        .from('post_reactions')
        .delete()
        .eq('id', existing.id)

      if (!delErr) {
        setReactionsByPost((prev) => ({
          ...prev,
          [postId]: (prev[postId] ?? []).filter((r) => r.id !== existing.id),
        }))
      }
    } else {
      const { data, error: insErr } = await supabase
        .from('post_reactions')
        .insert({ post_id: postId, user_id: profile.id })
        .select('*')
        .single()

      if (!insErr && data) {
        const row = data as ReactionRow
        setReactionsByPost((prev) => ({
          ...prev,
          [postId]: [
            ...(prev[postId] ?? []),
            {
              id: row.id,
              postId: row.post_id,
              userId: row.user_id,
              createdAt: row.created_at,
            },
          ],
        }))
      }
    }
  }

  async function handleAddComment(e: React.FormEvent, postId: number) {
    e.preventDefault()
    const text = (commentDrafts[postId] ?? '').trim()
    if (!text) return

    const { data, error: cmErr } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        author_id: profile.id,
        content: text,
      })
      .select('*, profiles:author_id(name)')
      .single()

    if (!cmErr && data) {
      const row = data as CommentRow
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [
          ...(prev[postId] ?? []),
          {
            id: row.id,
            postId: row.post_id,
            authorId: row.author_id,
            content: row.content,
            createdAt: row.created_at,
            authorName: row.profiles?.name ?? profile.name,
          },
        ],
      }))
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }))
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-center shadow-lg sm:flex-row sm:text-left">
        <div>
          <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-moss-300">
            <Sparkles className="h-5 w-5 text-moss-400" />
            Kidz Zone
          </h2>
          <p className="mt-1 text-xs text-emerald-200/75 sm:text-sm">
            Daily mahi, games, and celebration moments with tamariki.
          </p>
        </div>

        {canPost && (
          <button
            type="button"
            onClick={() => setShowComposer((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2.5 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
          >
            <Plus className="h-4 w-4" />
            {showComposer ? 'Close Post' : 'New Update'}
          </button>
        )}
      </div>

      {showComposer && canPost && (
        <form
          onSubmit={handleCreatePost}
          className="space-y-3.5 rounded-2xl border border-moss-400/40 bg-forest-800/95 p-5 shadow-xl"
        >
          <h3 className="text-base font-bold text-moss-300">
            Share a Kidz Zone Moment
          </h3>

          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Headline
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Afternoon kapa haka & obstacle course"
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              What happened today?
            </label>
            <textarea
              required
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share highlights from the session..."
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
              <ImageIcon className="h-3.5 w-3.5 text-moss-400" />
              Photo URL (optional)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Publishing...' : 'Publish to Kidz Zone'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/65 p-4 text-center text-sm font-semibold text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
          Loading Kidz Zone updates...
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/80 p-6 text-center text-sm text-emerald-200/80">
          No Kidz Zone posts yet. Check back soon for tamariki highlights!
        </div>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => {
            const reactions = reactionsByPost[post.id] ?? []
            const hasReacted = reactions.some((r) => r.userId === profile.id)
            const comments = commentsByPost[post.id] ?? []

            return (
              <article
                key={post.id}
                className="rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-5 shadow-md"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-300/70">
                  <span className="font-semibold text-moss-300">
                    {post.authorName}
                  </span>
                  <span>
                    {new Date(post.createdAt).toLocaleDateString('en-NZ', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-moss-200">
                  {post.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-emerald-100/85">
                  {post.content}
                </p>

                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    className="mt-3.5 max-h-80 w-full rounded-xl border border-emerald-500/20 object-cover"
                  />
                )}

                <div className="mt-4 flex items-center gap-3 border-t border-emerald-500/15 pt-3">
                  <button
                    type="button"
                    onClick={() => handleToggleHeart(post.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      hasReacted
                        ? 'border border-rose-400/40 bg-rose-950/75 text-rose-200'
                        : 'border border-emerald-500/20 bg-forest-950/70 text-emerald-200 hover:border-moss-400/40'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${hasReacted ? 'fill-rose-400 text-rose-400' : ''}`}
                    />
                    {reactions.length}
                  </button>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200/75">
                    <MessageCircle className="h-3.5 w-3.5 text-moss-400" />
                    {comments.length}
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {comments.map((cm) => (
                    <div
                      key={cm.id}
                      className="rounded-xl border border-emerald-500/15 bg-forest-950/65 px-3 py-2 text-xs"
                    >
                      <span className="font-bold text-moss-300">
                        {cm.authorName}:{' '}
                      </span>
                      <span className="text-emerald-100/85">{cm.content}</span>
                    </div>
                  ))}

                  <form
                    onSubmit={(e) => handleAddComment(e, post.id)}
                    className="flex gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={commentDrafts[post.id] ?? ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      placeholder="Add a supportive kōrero..."
                      className="flex-1 rounded-xl border border-emerald-500/25 bg-forest-950/85 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Send comment"
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-moss-500 px-3 py-1.5 text-forest-950 transition hover:bg-moss-400"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
