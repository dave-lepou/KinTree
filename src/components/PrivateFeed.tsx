import { useEffect, useState } from 'react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { Post, Venue } from '../models/database'

interface PrivateFeedProps {
  venueId?: number
}

interface WhanauOption {
  id: string
  name: string
}

export default function PrivateFeed({ venueId }: PrivateFeedProps) {
  const { profile } = useUserProfile()
  const isStaffOrAdmin = profile.role === 'admin' || profile.role === 'staff'

  const [venues, setVenues] = useState<Venue[]>([])
  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(
    venueId ?? null,
  )

  // Staff/Admin whānau conversation switcher state
  const [whanauList, setWhanauList] = useState<WhanauOption[]>([])
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('')

  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState<string>('')
  const [content, setContent] = useState<string>('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [editingPostId, setEditingPostId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)

  // 1. Resolve venue ID (from prop, parent's child, or org venues for staff/admin)
  useEffect(() => {
    if (venueId) {
      setSelectedVenueId(venueId)
      return
    }

    async function loadInitialVenue() {
      if (!isStaffOrAdmin) {
        const { data: childData, error: childErr } = await supabase
          .from('children')
          .select('venue_id')
          .limit(1)
          .single()

        if (childErr) {
          setError('No linked venue found for your whānau account.')
          setLoading(false)
          return
        }

        setSelectedVenueId(childData.venue_id)
        return
      }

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

    loadInitialVenue()
  }, [venueId, isStaffOrAdmin])

  // 2. For Staff/Admin: load parents/whānau enrolled at the selected venue
  useEffect(() => {
    if (!isStaffOrAdmin || !selectedVenueId) return

    async function loadVenueWhanau() {
      const { data: childrenData } = await supabase
        .from('children')
        .select('parent_id')
        .eq('venue_id', selectedVenueId)

      const parentIds = Array.from(
        new Set((childrenData || []).map((c) => c.parent_id)),
      )

      if (parentIds.length === 0) {
        setWhanauList([])
        setSelectedFamilyId('')
        setPosts([])
        setLoading(false)
        return
      }

      const { data: parentProfiles } = await supabase
        .from('profiles')
        .select('id, name')
        .in('id', parentIds)
        .order('name')

      const options: WhanauOption[] = parentProfiles || []
      setWhanauList(options)

      if (options.length > 0) {
        setSelectedFamilyId((prev) =>
          options.some((o) => o.id === prev) ? prev : options[0].id,
        )
      } else {
        setSelectedFamilyId('')
        setLoading(false)
      }
    }

    loadVenueWhanau()
  }, [isStaffOrAdmin, selectedVenueId])

  // 3. Load private-feed posts for the active family thread
  useEffect(() => {
    if (!selectedVenueId) return
    if (isStaffOrAdmin && !selectedFamilyId) return

    async function loadPrivatePosts() {
      setLoading(true)
      setError(null)

      let query = supabase
        .from('posts')
        .select(
          'id, author_id, venue_id, type, target_family_id, title, content, image_url, created_at, profiles!posts_author_id_fkey(name)',
        )
        .eq('venue_id', selectedVenueId)
        .eq('type', 'private-feed')
        .order('created_at', { ascending: false })

      if (isStaffOrAdmin) {
        query = query.eq('target_family_id', selectedFamilyId)
      }

      const { data, error: postsErr } = await query

      if (postsErr) {
        setError(postsErr.message)
        setLoading(false)
        return
      }

      const mapped: Post[] = (data || []).map((p) => {
        const author = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles
        return {
          id: p.id,
          authorId: p.author_id,
          venueId: p.venue_id,
          type: 'private-feed',
          targetFamilyId: p.target_family_id,
          title: p.title,
          content: p.content,
          imageUrl: p.image_url,
          createdAt: p.created_at,
          authorName: author?.name ?? 'Member',
        }
      })

      setPosts(mapped)
      setLoading(false)
    }

    loadPrivatePosts()
  }, [selectedVenueId, isStaffOrAdmin, selectedFamilyId])

  const resetForm = () => {
    setTitle('')
    setContent('')
    setPhotoFile(null)
    setEditingPostId(null)
    setFormError(null)
  }

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedVenueId) return
    setFormError(null)

    if (isStaffOrAdmin && !selectedFamilyId) {
      setFormError('Please select a parent/whānau first.')
      return
    }

    if (!title.trim() || !content.trim()) {
      setFormError('Please enter both a subject/title and message.')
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
        .eq('author_id', profile.id)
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
      const filePath = `private-feed/venue-${selectedVenueId}/${profile.id}-${Date.now()}.${ext}`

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

    const resolvedTargetFamilyId = isStaffOrAdmin
      ? selectedFamilyId
      : profile.id

    const { data, error: insertErr } = await supabase
      .from('posts')
      .insert({
        author_id: profile.id,
        venue_id: selectedVenueId,
        type: 'private-feed',
        target_family_id: resolvedTargetFamilyId,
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
          type: 'private-feed',
          targetFamilyId: data.target_family_id,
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
    const { error: delErr } = await supabase
      .from('posts')
      .delete()
      .eq('id', postId)
      .eq('author_id', profile.id)

    if (!delErr) {
      setPosts((prev) => prev.filter((p) => p.id !== postId))
      if (editingPostId === postId) resetForm()
    }
  }

  const activeWhanauName =
    whanauList.find((w) => w.id === selectedFamilyId)?.name ?? 'Selected Whānau'

  return (
    <section>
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
        <div>
          <h2>
            {isStaffOrAdmin
              ? `Private Whānau Thread — ${activeWhanauName}`
              : 'Your Whānau Private Feed'}
          </h2>
          <p
            style={{
              fontSize: '0.85rem',
              color: '#4b5563',
              marginTop: '0.2rem',
            }}
          >
            {isStaffOrAdmin
              ? 'Select a parent/whānau below to view and send private updates.'
              : 'Private messages and updates between your whānau and venue staff.'}
          </p>
        </div>

        {isStaffOrAdmin && (
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {!venueId && venues.length > 1 && selectedVenueId !== null && (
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

            <select
              value={selectedFamilyId}
              onChange={(e) => {
                setSelectedFamilyId(e.target.value)
                resetForm()
              }}
              style={inputStyle}
            >
              {whanauList.length === 0 ? (
                <option value="">No parents at this venue</option>
              ) : (
                whanauList.map((w) => (
                  <option key={w.id} value={w.id}>
                    Whānau: {w.name}
                  </option>
                ))
              )}
            </select>
          </div>
        )}
      </div>

      {selectedVenueId !== null && (!isStaffOrAdmin || selectedFamilyId) && (
        <form onSubmit={handleSavePost} style={cardStyle}>
          <h4 style={{ marginBottom: '0.6rem' }}>
            {editingPostId !== null
              ? 'Edit Your Private Post'
              : isStaffOrAdmin
                ? `Message ${activeWhanauName}`
                : 'Send a Private Note to Staff'}
          </h4>

          <input
            type="text"
            placeholder="Subject / title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ ...inputStyle, width: '100%', marginBottom: '0.5rem' }}
          />

          <textarea
            placeholder="Write a private message or update..."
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
                  : 'Send Private Post'}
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
        <p style={{ marginTop: '1rem' }}>Loading private feed...</p>
      ) : error ? (
        <p style={{ color: '#dc2626', marginTop: '1rem' }}>Error: {error}</p>
      ) : posts.length === 0 ? (
        <div style={{ ...cardStyle, marginTop: '1rem' }}>
          <p style={{ color: '#4b5563' }}>
            No private messages in this thread yet.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.9rem', marginTop: '1rem' }}>
          {posts.map((post) => {
            const isOwnPost = post.authorId === profile.id

            return (
              <article key={post.id} style={cardStyle}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.35rem',
                  }}
                >
                  <h4>{post.title}</h4>
                  {isOwnPost && (
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        onClick={() => startEditing(post)}
                        style={secondaryBtnStyle}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        style={dangerBtnStyle}
                      >
                        Delete
                      </button>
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
                      maxHeight: '300px',
                      borderRadius: '8px',
                      objectFit: 'cover',
                    }}
                  />
                )}

                <p
                  style={{
                    fontSize: '0.78rem',
                    color: '#6b7280',
                    marginTop: '0.65rem',
                  }}
                >
                  {post.authorName} ·{' '}
                  {new Date(post.createdAt).toLocaleDateString('en-NZ')}
                </p>
              </article>
            )
          })}
        </div>
      )}
    </section>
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
