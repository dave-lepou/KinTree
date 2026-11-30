import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import {
  Megaphone,
  Pin,
  MessageSquare,
  Send,
  ShieldAlert,
  MapPin,
} from 'lucide-react'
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

interface VenueRow {
  id: number
  organization_id: number
  name: string
  address: string | null
}

interface StaffVenueJoinRow {
  venue_id: number
  venues: VenueRow | VenueRow[] | null
}

interface AuthorJoin {
  name?: string | null
  role?: string | null
}

interface StaffPostRow {
  id: number
  author_id: string
  venue_id: number | null
  title: string
  content: string
  is_announcement: boolean | null
  created_at: string
  profiles?: AuthorJoin | AuthorJoin[] | null
}

function mapStaffPostRow(
  p: StaffPostRow,
  fallbackName = 'Team Member',
  fallbackRole = 'staff',
): StaffPost {
  const author = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles
  return {
    id: p.id,
    authorId: p.author_id,
    authorName: author?.name ?? fallbackName,
    authorRole: author?.role ?? fallbackRole,
    venueId: p.venue_id,
    title: p.title,
    content: p.content,
    isAnnouncement: Boolean(p.is_announcement),
    createdAt: p.created_at,
  }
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

        loadedVenues = ((vData ?? []) as VenueRow[]).map((v) => ({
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

        loadedVenues = ((svData ?? []) as StaffVenueJoinRow[])
          .map((row) =>
            Array.isArray(row.venues) ? row.venues[0] : row.venues,
          )
          .filter((v): v is VenueRow => Boolean(v))
          .map((v) => ({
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
        const mapped = ((postsData ?? []) as StaffPostRow[]).map((p) =>
          mapStaffPostRow(p),
        )
        setPosts(mapped)
        setError(null)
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
      const newPost = mapStaffPostRow(
        data as StaffPostRow,
        profile.name,
        profile.role,
      )
      setPosts((prev) => [newPost, ...prev])
      setTitle('')
      setContent('')
      setIsAnnouncement(false)
    }

    setSubmitting(false)
  }

  if (!isStaffOrAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-400/35 bg-rose-950/60 p-6 text-center text-rose-200 shadow-lg">
        <ShieldAlert className="mx-auto mb-2 h-7 w-7 text-rose-300" />
        <h3 className="text-lg font-bold text-rose-200">Access Restricted</h3>
        <p className="mt-1 text-sm text-rose-200/80">
          The Staff Zone is only available to kaimahi (staff) and admins.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400"
        >
          Back to Dashboard
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
        Loading Staff Zone...
      </div>
    )
  }

  const announcements = posts.filter((p) => p.isAnnouncement)
  const teamMessages = posts.filter((p) => !p.isAnnouncement)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-center shadow-lg sm:text-left">
        <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-moss-300">
          <Megaphone className="h-5 w-5 text-moss-400" />
          Staff Zone
        </h2>
        <p className="mt-1 text-xs text-emerald-200/75 sm:text-sm">
          Internal announcements, shift handovers, and team messaging for staff
          and admins only.
        </p>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/65 p-4 text-center text-sm font-semibold text-rose-200">
          {error}
        </div>
      )}

      {/* New Staff Post / Announcement */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 shadow-lg">
        <h3 className="mb-3.5 text-base font-bold text-moss-300">
          Post to Team
        </h3>
        <form onSubmit={handleCreatePost} className="space-y-3.5">
          {venues.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Site / Venue Context
              </label>
              <select
                value={selectedVenueId}
                onChange={(e) =>
                  setSelectedVenueId(
                    e.target.value ? Number(e.target.value) : '',
                  )
                }
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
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
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Subject / Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Afternoon tea allergy check or van arrival update"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Message *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Share shift notes, updates, or reminders with the team..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          {profile.role === 'admin' && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-moss-200 sm:text-sm">
              <input
                type="checkbox"
                checked={isAnnouncement}
                onChange={(e) => setIsAnnouncement(e.target.checked)}
                className="h-4 w-4 accent-moss-500"
              />
              <Pin className="h-3.5 w-3.5 text-amber-300" />
              Pin as Official Staff Announcement
            </label>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Posting...' : 'Post Message'}
            </button>
          </div>
        </form>
      </section>

      {/* Pinned Announcements */}
      <section className="rounded-2xl border border-amber-400/30 bg-forest-800/90 p-5 shadow-lg">
        <h3 className="mb-3 inline-flex items-center gap-2 text-base font-bold text-amber-300">
          <Pin className="h-4 w-4" />
          Staff Announcements ({announcements.length})
        </h3>
        {announcements.length === 0 ? (
          <p className="text-xs text-emerald-200/70 sm:text-sm">
            No announcements pinned right now.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {announcements.map((post) => {
              const venueName = venues.find((v) => v.id === post.venueId)?.name
              return (
                <article
                  key={post.id}
                  className="rounded-xl border border-amber-400/35 bg-amber-950/35 p-4 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-amber-200/80">
                    <span className="font-bold text-amber-300">
                      {post.authorName}
                    </span>
                    <span>({post.authorRole})</span>
                    {venueName && (
                      <span className="inline-flex items-center gap-1">
                        • <MapPin className="h-3 w-3" /> {venueName}
                      </span>
                    )}
                    <span>
                      • {new Date(post.createdAt).toLocaleString('en-NZ')}
                    </span>
                  </div>
                  <h4 className="mt-1.5 text-base font-bold text-moss-200">
                    {post.title}
                  </h4>
                  <p className="mt-1 text-sm whitespace-pre-wrap text-emerald-100/90">
                    {post.content}
                  </p>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Team Messages */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 shadow-lg">
        <h3 className="mb-3 inline-flex items-center gap-2 text-base font-bold text-moss-300">
          <MessageSquare className="h-4 w-4 text-moss-400" />
          Team Messages ({teamMessages.length})
        </h3>
        {teamMessages.length === 0 ? (
          <p className="text-xs text-emerald-200/70 sm:text-sm">
            No team messages yet. Start the kōrero above!
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {teamMessages.map((post) => {
              const venueName = venues.find((v) => v.id === post.venueId)?.name
              return (
                <article
                  key={post.id}
                  className="rounded-xl border border-emerald-500/20 bg-forest-950/75 p-4 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-emerald-300/70">
                    <span className="font-bold text-moss-300">
                      {post.authorName}
                    </span>
                    <span>({post.authorRole})</span>
                    {venueName && (
                      <span className="inline-flex items-center gap-1">
                        • <MapPin className="h-3 w-3 text-moss-400" />{' '}
                        {venueName}
                      </span>
                    )}
                    <span>
                      • {new Date(post.createdAt).toLocaleString('en-NZ')}
                    </span>
                  </div>
                  <h4 className="mt-1.5 text-base font-bold text-moss-200">
                    {post.title}
                  </h4>
                  <p className="mt-1 text-sm whitespace-pre-wrap text-emerald-100/85">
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
