import { useEffect, useState } from 'react'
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

export function useKidzZoneFeed(userId: string, userName: string) {
  const [posts, setPosts] = useState<Post[]>([])
  const [reactionsByPost, setReactionsByPost] = useState<
    Record<number, PostReaction[]>
  >({})
  const [commentsByPost, setCommentsByPost] = useState<
    Record<number, PostComment[]>
  >({})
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
              if (!groupedComments[row.post_id]) {
                groupedComments[row.post_id] = []
              }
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

  async function createPost(payload: {
    title: string
    content: string
    imageUrl: string | null
  }) {
    setError(null)

    const { data, error: insErr } = await supabase
      .from('posts')
      .insert({
        author_id: userId,
        venue_id: 1,
        type: 'kidz-zone',
        title: payload.title,
        content: payload.content,
        image_url: payload.imageUrl,
      })
      .select('*, profiles:author_id(name)')
      .single()

    if (insErr) {
      setError(insErr.message)
      return false
    }

    if (data) {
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
        authorName: row.profiles?.name ?? userName,
      }
      setPosts((prev) => [created, ...prev])
    }

    return true
  }

  async function toggleHeart(postId: number) {
    const currentList = reactionsByPost[postId] ?? []
    const existing = currentList.find((r) => r.userId === userId)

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
        .insert({ post_id: postId, user_id: userId })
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

  async function addComment(postId: number, text: string) {
    const { data, error: cmErr } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        author_id: userId,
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
            authorName: row.profiles?.name ?? userName,
          },
        ],
      }))
      return true
    }

    return false
  }

  return {
    posts,
    reactionsByPost,
    commentsByPost,
    loading,
    error,
    createPost,
    toggleHeart,
    addComment,
  }
}
