import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import { supabase } from '../utils/supabaseClient'
import type { UserProfile, Venue } from '../models/database'

interface OutletContextType {
  profile: UserProfile
}

interface StaffPost {
  id: number
  authorId: string
  authorName: string
  authorRole: string
  venueId: number | null
  title: string
  content: string
  isAnnouncement: boolean
  createdAt: string
}

export default function StaffZone() {
  const { profile } = useOutletContext<OutletContextType>()
  const isStaffOrAdmin = profile.role === 'staff' || profile.role === 'admin'

  const [venues, setVenues] = useState<Venue[]>([])
  const [selectedVenueId, setSelectedVenueId] = useState<number | ''>('')
  const [posts, setPosts] = useState<StaffPost[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isAnnouncement, setIsAnnouncement] = useState(false)
  const [loading, setLoading] = useState<boolean>(isStaffOrAdmin)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isStaffOrAdmin) return

    let cancelled = false

    async function fetchInitialData() {
      setError(null)

      let loadedVenues: Venue[] = []

      if (profile.role === 'admin') {
        const { data: vData, error: vErr } = await supabase
          .from('venues')
          .select('id, organization_id, name, address')
          .eq('organization_id', profile.organizationId)
          .order('name')

        if (cancelled) return
        if (vErr) {
          setError(vErr.message)
          setLoading(false)
          return
        }

        loadedVenues = (vData || []).map((v) => ({
          id: v.id,
          organizationId: v.organization_id,
          name: v.name,
          address: v.address,
        }))
      } else {
        const { data: svData, error: svErr } = await supabase
          .from('staff_venues')
          .select('venue_id, venues(id, organization_id, name, address)')
          .eq('profile_id', profile.id)

        if (cancelled) return
        if (svErr) {
          setError(svErr.message)
          setLoading(false)
          return
        }

        loadedVenues = (svData || [])
          .map((row: any) =>
            Array.isArray(row.venues) ? row.venues[0] : row.venues,
          )
          .filter(Boolean)
          .map((v: any) => ({
            id: v.id,
            organizationId: v.organization_id,
            name: v.name,
            address: v.address,
          }))
      }

      const { data: postsData, error: postsErr } = await supabase
        .from('posts')
        .select(
          'id, author_id, venue_id, title, content, is_announcement, created_at, profiles!posts_author_id_fkey(name, role)',
        )
        .eq('type', 'staff-zone')
        .order('created_at', { ascending: false })

      if (cancelled) return

      setVenues(loadedVenues)
      if (loadedVenues.length > 0) {
        setSelectedVenueId((prev) => (prev === '' ? loadedVenues[0].id : prev))
      }

      if (postsErr) {
        setError(postsErr.message)
      } else {
        const mapped: StaffPost[] = (postsData || []).map((p: any) => {
          const author = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles
          return {
            id: p.id,
            authorId: p.author_id,
            authorName: author?.name ?? 'Team Member',
            authorRole: author?.role ?? 'staff',
            venueId: p.venue_id,
            title: p.title,
            content: p.content,
            isAnnouncement: Boolean(p.is_announcement),
            createdAt: p.created_at,
          }
        })
        setPosts(mapped)
      }

      setLoading(false)
    }

    void fetchInitialData()

    return () => {
      cancelled = true
    }
  }, [isStaffOrAdmin, profile.id, profile.role, profile.organizationId])

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return

    setSubmitting(true)
    setError(null)

    const { data, error: insertErr } = await supabase
      .from('posts')
      .insert({
        author_id: profile.id,
        venue_id: selectedVenueId ? Number(selectedVenueId) : null,
        type: 'staff-zone',
        target_family_id: null,
        title: title.trim(),
        content: content.trim(),
        is_announcement: profile.role === 'admin' ? isAnnouncement : false,
      })
      .select(
        'id, author_id, venue_id, title, content, is_announcement, created_at, profiles!posts_author_id_fkey(name, role)',
      )
      .single()

    if (insertErr) {
      setError(insertErr.message)
    } else if (data) {
      const author = Array.isArray(data.profiles)
        ? data.profiles[0]
        : data.profiles
      const newPost: StaffPost = {
        id: data.id,
        authorId: data.author_id,
        authorName: author?.name ?? profile.name,
        authorRole: author?.role ?? profile.role,
        venueId: data.venue_id,
        title: data.title,
        content: data.content,
        isAnnouncement: Boolean(data.is_announcement),
        createdAt: data.created_at,
      }
      setPosts((prev) => [newPost, ...prev])
      setTitle('')
      setContent('')
      setIsAnnouncement(false)
    }

    setSubmitting(false)
  }

  if (!isStaffOrAdmin) {
    return (
      <div style={cardStyle}>
        <h3>Access Restricted</h3>
        <p>The Staff Zone is only available to kaimahi (staff) and admins.</p>
      </div>
    )
  }

  if (loading) return <p>Loading Staff Zone...</p>

  const announcements = posts.filter((p) => p.isAnnouncement)
  const teamMessages = posts.filter((p) => !p.isAnnouncement)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <div>
        <h2>Staff Zone 📣</h2>
        <p style={{ color: '#4b5563', margin: '0.25rem 0 0' }}>
          Internal announcements, shift handovers, and team messaging for staff
          and admins only.
        </p>
      </div>

      {error && <div style={errorStyle}>{error}</div>}

      {/* New Staff Post / Announcement */}
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Post to Team</h3>
        <form
          onSubmit={handleCreatePost}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
        >
          {venues.length > 0 && (
            <div>
              <label style={labelStyle}>Site / Venue Context</label>
              <select
                value={selectedVenueId}
                onChange={(e) =>
                  setSelectedVenueId(
                    e.target.value ? Number(e.target.value) : '',
                  )
                }
                style={inputStyle}
              >
                <option value="">All Assigned / General</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={labelStyle}>Subject / Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Afternoon tea allergy check or van arrival update"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Message *</label>
            <textarea
              required
              rows={3}
              placeholder="Share shift notes, updates, or reminders with the team..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              style={inputStyle}
            />
          </div>

          {profile.role === 'admin' && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem',
                fontWeight: 'bold',
                color: '#1f2937',
              }}
            >
              <input
                type="checkbox"
                checked={isAnnouncement}
                onChange={(e) => setIsAnnouncement(e.target.checked)}
              />
              Pin as Official Staff Announcement
            </label>
          )}

          <button type="submit" disabled={submitting} style={buttonStyle}>
            {submitting ? 'Posting...' : 'Post Message'}
          </button>
        </form>
      </section>

      {/* Announcements */}
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>
          📌 Staff Announcements ({announcements.length})
        </h3>
        {announcements.length === 0 ? (
          <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
            No announcements pinned right now.
          </p>
        ) : (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
          >
            {announcements.map((post) => {
              const venueName = venues.find((v) => v.id === post.venueId)?.name
              return (
                <article
                  key={post.id}
                  style={{
                    ...postCardStyle,
                    background: '#fffbeb',
                    borderColor: '#f59e0b',
                  }}
                >
                  <div style={{ fontSize: '0.8rem', color: '#92400e' }}>
                    <strong>{post.authorName}</strong> ({post.authorRole})
                    {venueName ? ` • ${venueName}` : ''} •{' '}
                    {new Date(post.createdAt).toLocaleString('en-NZ')}
                  </div>
                  <h4 style={{ margin: '0.35rem 0' }}>{post.title}</h4>
                  <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                    {post.content}
                  </p>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Team Messages */}
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>
          💬 Team Messages ({teamMessages.length})
        </h3>
        {teamMessages.length === 0 ? (
          <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
            No team messages yet. Start the kōrero above!
          </p>
        ) : (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
          >
            {teamMessages.map((post) => {
              const venueName = venues.find((v) => v.id === post.venueId)?.name
              return (
                <article key={post.id} style={postCardStyle}>
                  <div style={{ fontSize: '0.8rem', color: '#4b5563' }}>
                    <strong>{post.authorName}</strong> ({post.authorRole})
                    {venueName ? ` • ${venueName}` : ''} •{' '}
                    {new Date(post.createdAt).toLocaleString('en-NZ')}
                  </div>
                  <h4 style={{ margin: '0.35rem 0' }}>{post.title}</h4>
                  <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                    {post.content}
                  </p>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

const cardStyle: React.CSSProperties = {
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '1.25rem',
  background: '#ffffff',
}

const postCardStyle: React.CSSProperties = {
  border: '1px solid #e5e7eb',
  borderRadius: '6px',
  padding: '0.9rem',
  background: '#f9fafb',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 'bold',
  marginBottom: '0.3rem',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.5rem',
  borderRadius: '6px',
  border: '1px solid #cbd5e1',
  fontSize: '0.95rem',
  boxSizing: 'border-box',
}

const buttonStyle: React.CSSProperties = {
  alignSelf: 'flex-start',
  padding: '0.55rem 1rem',
  background: '#2c5e43',
  color: '#ffffff',
  border: 'none',
  borderRadius: '6px',
  fontWeight: 'bold',
  cursor: 'pointer',
}

const errorStyle: React.CSSProperties = {
  padding: '0.75rem 1rem',
  background: '#fee2e2',
  color: '#991b1b',
  borderRadius: '6px',
  fontWeight: 'bold',
}
