import { useEffect, useState } from 'react'
import { HeartHandshake, Lock, Plus, Send } from 'lucide-react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { Post } from '../models/database'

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

interface ParentOption {
  id: string
  name: string
}

export default function PrivateFeed() {
  const { profile } = useUserProfile()
  const isStaffOrAdmin = profile.role === 'admin' || profile.role === 'staff'

  const [posts, setPosts] = useState<Post[]>([])
  const [parents, setParents] = useState<ParentOption[]>([])
  const [targetFamilyId, setTargetFamilyId] = useState<string>('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [showComposer, setShowComposer] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadPrivateFeed() {
      const feedQuery = supabase
        .from('posts')
        .select('*, profiles:author_id(name)')
        .eq('type', 'private-feed')
        .order('created_at', { ascending: false })

      const { data: postData, error: postErr } = isStaffOrAdmin
        ? await feedQuery
        : await feedQuery.eq('target_family_id', profile.id)

      if (cancelled) return

      if (postErr) {
        setError(postErr.message)
        setLoading(false)
        return
      }

      const rows = (postData ?? []) as PostRow[]
      setPosts(
        rows.map((r) => ({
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
        })),
      )

      if (isStaffOrAdmin) {
        const { data: parentRows } = await supabase
          .from('profiles')
          .select('id, name')
          .eq('organization_id', profile.organizationId)
          .eq('role', 'parent')
          .order('name')

        if (!cancelled && parentRows) {
          const list = parentRows as ParentOption[]
          setParents(list)
          if (list.length > 0) {
            setTargetFamilyId((prev) => prev || list[0].id)
          }
        }
      }

      setError(null)
      setLoading(false)
    }

    void loadPrivateFeed()

    return () => {
      cancelled = true
    }
  }, [isStaffOrAdmin, profile.id, profile.organizationId])

  async function handleSendPrivateNote(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return

    setSubmitting(true)
    setError(null)

    const { data, error: insErr } = await supabase
      .from('posts')
      .insert({
        author_id: profile.id,
        venue_id: 1,
        type: 'private-feed',
        target_family_id: isStaffOrAdmin ? targetFamilyId || null : profile.id,
        title: title.trim(),
        content: content.trim(),
        image_url: null,
      })
      .select('*, profiles:author_id(name)')
      .single()

    if (insErr) {
      setError(insErr.message)
    } else if (data) {
      const row = data as PostRow
      setPosts((prev) => [
        {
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
        },
        ...prev,
      ])
      setTitle('')
      setContent('')
      setShowComposer(false)
    }

    setSubmitting(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-center shadow-lg sm:flex-row sm:text-left">
        <div>
          <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-moss-300">
            <HeartHandshake className="h-5 w-5 text-moss-400" />
            Private Whānau Feed
          </h2>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-200/75 sm:text-sm">
            <Lock className="h-3.5 w-3.5 text-moss-400" />
            Direct, privacy-scoped updates for whānau and kaimahi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowComposer((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2.5 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
        >
          <Plus className="h-4 w-4" />
          {showComposer ? 'Close Note' : 'New Private Note'}
        </button>
      </div>

      {showComposer && (
        <form
          onSubmit={handleSendPrivateNote}
          className="space-y-3.5 rounded-2xl border border-moss-400/40 bg-forest-800/95 p-5 shadow-xl"
        >
          {isStaffOrAdmin && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Target Whānau
              </label>
              <select
                value={targetFamilyId}
                onChange={(e) => setTargetFamilyId(e.target.value)}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
              >
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Subject
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pick-up reminder or afternoon check-in"
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Message
            </label>
            <textarea
              required
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your private update..."
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Sending...' : 'Send Private Note'}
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
          Loading private feed...
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/80 p-6 text-center text-sm text-emerald-200/80">
          No private whānau notes yet.
        </div>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => (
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
              <h3 className="text-lg font-bold text-moss-200">{post.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-emerald-100/85">
                {post.content}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
