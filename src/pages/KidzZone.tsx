// src/pages/KidzZone.tsx
import { useEffect, useState } from 'react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { Post, Venue } from '../models/database'

export default function KidzZone() {
  const { profile } = useUserProfile()

  const [venues, setVenues] = useState<Venue[]>([])
  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const [heartCounts, setHeartCounts] = useState<Record<number, number>>({})
  const [userHearted, setUserHearted] = useState<Record<number, boolean>>({})

  const [title, setTitle] = useState<string>('')
  const [content, setContent] = useState<string>('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [editingPostId, setEditingPostId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)

  const canCreateOrEdit = profile.role === 'admin' || profile.role === 'staff'
  const canDelete = profile.role === 'admin'

  useEffect(() => {
    async function loadVenues() {
      const { data, error: venueErr } = await supabase
        .from('venues')
        .select('id, organization_id, name, address')
        .order('id')

      if (venueErr) {
        setError(venueErr.message)
        setLoading(false)
        return
      }

      const mapped: Venue[] = (data || []).map((v) => ({
        id: v.id,
        organizationId: v.organization_id,
        name: v.name,
        address: v.address,
      }))
      setVenues(mapped)
      if (mapped.length > 0) {
        setSelectedVenueId((prev) => prev ?? mapped[0].id)
      } else {
        setLoading(false)
      }
    }

    loadVenues()
  }, [])

  useEffect(() => {
    if (!selectedVenueId) return

    async function loadKidzZonePosts() {
      setLoading(true)
      setError(null)

      const { data: postsData, error: postsErr } = await supabase
        .from('posts')
        .select(
          'id, author_id, venue_id, type, target_family_id, title, content, image_url, created_at, profiles!posts_author_id_fkey(name)',
        )
        .eq('venue_id', selectedVenueId)
        .eq('type', 'kidz-zone')
        .order('created_at', { ascending: false })

      if (postsErr) {
        setError(postsErr.message)
        setLoading(false)
        return
      }

      const mappedPosts: Post[] = (postsData || []).map((p) => {
        const author = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles
        return {
          id: p.id,
          authorId: p.author_id,
          venueId: p.venue_id,
          type: 'kidz-zone',
          targetFamilyId: null,
          title: p.title,
          content: p.content,
          imageUrl: p.image_url,
          createdAt: p.created_at,
          authorName: author?.name ?? 'Staff',
        }
      })

      setPosts(mappedPosts)

      if (mappedPosts.length > 0) {
        const postIds = mappedPosts.map((p) => p.id)
        const { data: reactions } = await supabase
          .from('post_reactions')
          .select('post_id, user_id')
          .in('post_id', postIds)

        const counts: Record<number, number> = {}
        const mine: Record<number, boolean> = {}
        ;(reactions || []).forEach((r) => {
          counts[r.post_id] = (counts[r.post_id] ?? 0) + 1
          if (r.user_id === profile.id) {
            mine[r.post_id] = true
          }
        })
        setHeartCounts(counts)
        setUserHearted(mine)
      } else {
        setHeartCounts({})
        setUserHearted({})
      }

      setLoading(false)
    }

    loadKidzZonePosts()
  }, [selectedVenueId, profile.id])

  const resetForm = () => {
    setTitle('')
    setContent('')
    setPhotoFile(null)
    setEditingPostId(null)
    setFormError(null)
  }

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canCreateOrEdit || !selectedVenueId) return
    setFormError(null)

    if (!title.trim() || !content.trim()) {
      setFormError('Please enter both a title and content.')
      return
    }

    setSubmitting(true)

    if (editingPostId !== null) {
      const { data, error: updateErr } = await supabase
        .from('posts')
        .update({
          title: title.trim(),
          content: content.trim(),
        })
        .eq('id', editingPostId)
        .select(
          'id, author_id, venue_id, type, target_family_id, title, content, image_url, created_at, profiles!posts_author_id_fkey(name)',
        )
        .single()

      if (updateErr) {
        setFormError(updateErr.message)
      } else if (data) {
        const author = Array.isArray(data.profiles)
          ? data.profiles[0]
          : data.profiles
        setPosts((prev) =>
          prev.map((item) =>
            item.id === editingPostId
              ? {
                  ...item,
                  title: data.title,
                  content: data.content,
                  authorName: author?.name ?? item.authorName,
                }
              : item,
          ),
        )
        resetForm()
      }
      setSubmitting(false)
      return
    }

    let uploadedImageUrl: string | null = null
    if (photoFile) {
      const ext = photoFile.name.split('.').pop() || 'jpg'
      const filePath = `kidz-zone/venue-${selectedVenueId}/${profile.id}-${Date.now()}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('posts-photos')
        .upload(filePath, photoFile)

      if (uploadErr) {
        setFormError(`Photo upload failed: ${uploadErr.message}`)
        setSubmitting(false)
        return
      }

      const { data: urlData } = supabase.storage
        .from('posts-photos')
        .getPublicUrl(filePath)
      uploadedImageUrl = urlData.publicUrl
    }

    const { data, error: insertErr } = await supabase
      .from('posts')
      .insert({
        author_id: profile.id,
        venue_id: selectedVenueId,
        type: 'kidz-zone',
        target_family_id: null,
        title: title.trim(),
        content: content.trim(),
        image_url: uploadedImageUrl,
      })
      .select(
        'id, author_id, venue_id, type, target_family_id, title, content, image_url, created_at, profiles!posts_author_id_fkey(name)',
      )
      .single()

    if (insertErr) {
      setFormError(insertErr.message)
    } else if (data) {
      const author = Array.isArray(data.profiles)
        ? data.profiles[0]
        : data.profiles
      setPosts((prev) => [
        {
          id: data.id,
          authorId: data.author_id,
          venueId: data.venue_id,
          type: 'kidz-zone',
          targetFamilyId: null,
          title: data.title,
          content: data.content,
          imageUrl: data.image_url,
          createdAt: data.created_at,
          authorName: author?.name ?? profile.name,
        },
        ...prev,
      ])
      resetForm()
    }

    setSubmitting(false)
  }

  const startEditing = (post: Post) => {
    setEditingPostId(post.id)
    setTitle(post.title)
    setContent(post.content)
    setPhotoFile(null)
    setFormError(null)
  }

  const handleDeletePost = async (postId: number) => {
    if (!canDelete) return
    const { error: delErr } = await supabase
      .from('posts')
      .delete()
      .eq('id', postId)

    if (!delErr) {
      setPosts((prev) => prev.filter((p) => p.id !== postId))
      if (editingPostId === postId) resetForm()
    }
  }

  const handleToggleHeart = async (postId: number) => {
    const already = Boolean(userHearted[postId])
    if (already) {
      const { error: delErr } = await supabase
        .from('post_reactions')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', profile.id)

      if (!delErr) {
        setUserHearted((prev) => ({ ...prev, [postId]: false }))
        setHeartCounts((prev) => ({
          ...prev,
          [postId]: Math.max((prev[postId] ?? 1) - 1, 0),
        }))
      }
    } else {
      const { error: insErr } = await supabase
        .from('post_reactions')
        .insert({ post_id: postId, user_id: profile.id })

      if (!insErr) {
        setUserHearted((prev) => ({ ...prev, [postId]: true }))
        setHeartCounts((prev) => ({
          ...prev,
          [postId]: (prev[postId] ?? 0) + 1,
        }))
      }
    }
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <h2>Kidz Zone — Community Updates</h2>

        {venues.length > 0 && selectedVenueId !== null && (
          <select
            value={selectedVenueId}
            onChange={(e) => setSelectedVenueId(Number(e.target.value))}
            style={inputStyle}
          >
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {canCreateOrEdit && selectedVenueId !== null && (
        <form onSubmit={handleSavePost} style={cardStyle}>
          <h3 style={{ marginBottom: '0.6rem' }}>
            {editingPostId !== null
              ? 'Edit Kidz Zone Post'
              : 'New Kidz Zone Post'}
          </h3>

          <input
            type="text"
            placeholder="Post title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ ...inputStyle, width: '100%', marginBottom: '0.5rem' }}
          />

          <textarea
            placeholder="Share community highlights with whānau..."
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            style={{
              ...inputStyle,
              width: '100%',
              marginBottom: '0.5rem',
              fontFamily: 'inherit',
            }}
          />

          {editingPostId === null && (
            <div style={{ marginBottom: '0.65rem' }}>
              <label
                style={{
                  fontSize: '0.82rem',
                  display: 'block',
                  marginBottom: '0.25rem',
                }}
              >
                Optional Photo:
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              />
            </div>
          )}

          {formError && (
            <p
              style={{
                color: '#dc2626',
                fontSize: '0.85rem',
                marginBottom: '0.5rem',
              }}
            >
              {formError}
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" disabled={submitting} style={primaryBtnStyle}>
              {submitting
                ? 'Saving...'
                : editingPostId !== null
                  ? 'Save Changes'
                  : 'Publish Post'}
            </button>
            {editingPostId !== null && (
              <button
                type="button"
                onClick={resetForm}
                style={secondaryBtnStyle}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {loading ? (
        <p>Loading Kidz Zone...</p>
      ) : error ? (
        <p style={{ color: '#dc2626' }}>Error: {error}</p>
      ) : posts.length === 0 ? (
        <div style={cardStyle}>
          <p style={{ color: '#4b5563' }}>
            No Kidz Zone posts yet for this venue.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
          {posts.map((post) => {
            const isHearted = Boolean(userHearted[post.id])
            const count = heartCounts[post.id] ?? 0

            return (
              <article key={post.id} style={cardStyle}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.4rem',
                  }}
                >
                  <h3>{post.title}</h3>
                  {canCreateOrEdit && (
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        onClick={() => startEditing(post)}
                        style={secondaryBtnStyle}
                      >
                        Edit
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          style={dangerBtnStyle}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <p style={{ whiteSpace: 'pre-wrap' }}>{post.content}</p>

                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    style={{
                      marginTop: '0.75rem',
                      maxWidth: '100%',
                      maxHeight: '320px',
                      borderRadius: '8px',
                      objectFit: 'cover',
                    }}
                  />
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '0.75rem',
                    paddingTop: '0.6rem',
                    borderTop: '1px solid #f3f4f6',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                    {post.authorName} ·{' '}
                    {new Date(post.createdAt).toLocaleDateString('en-NZ')}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleToggleHeart(post.id)}
                    style={{
                      padding: '0.3rem 0.65rem',
                      borderRadius: '999px',
                      border: isHearted
                        ? '1px solid #fca5a5'
                        : '1px solid #d1d5db',
                      background: isHearted ? '#fef2f2' : '#f9fafb',
                      color: isHearted ? '#dc2626' : '#374151',
                      fontWeight: 'bold',
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    {isHearted ? '❤️' : '🤍'} {count}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

const cardStyle: React.CSSProperties = {
  padding: '1rem 1.25rem',
  background: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
}

const inputStyle: React.CSSProperties = {
  padding: '0.5rem 0.65rem',
  borderRadius: '6px',
  border: '1px solid #d1d5db',
  fontSize: '0.9rem',
}

const primaryBtnStyle: React.CSSProperties = {
  padding: '0.45rem 0.9rem',
  background: '#2c5e43',
  color: '#ffffff',
  border: 'none',
  borderRadius: '6px',
  fontWeight: 'bold',
  fontSize: '0.82rem',
  cursor: 'pointer',
}

const secondaryBtnStyle: React.CSSProperties = {
  padding: '0.4rem 0.75rem',
  background: '#f3f4f6',
  color: '#374151',
  border: '1px solid #d1d5db',
  borderRadius: '6px',
  fontSize: '0.8rem',
  cursor: 'pointer',
}

const dangerBtnStyle: React.CSSProperties = {
  padding: '0.4rem 0.75rem',
  background: '#fee2e2',
  color: '#b91c1c',
  border: '1px solid #fca5a5',
  borderRadius: '6px',
  fontWeight: 'bold',
  fontSize: '0.8rem',
  cursor: 'pointer',
}
