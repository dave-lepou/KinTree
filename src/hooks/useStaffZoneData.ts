import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabaseClient'
import type { UserProfile, Venue } from '../models/database'

export interface StaffPost {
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

async function loadAccessibleVenues(
  profile: UserProfile,
): Promise<{ venues: Venue[]; error: string | null }> {
  if (profile.role === 'admin') {
    const { data, error } = await supabase
      .from('venues')
      .select('id, organization_id, name, address')
      .eq('organization_id', profile.organizationId)
      .order('name')

    if (error) {
      return { venues: [], error: error.message }
    }

    const venues = ((data ?? []) as VenueRow[]).map((v) => ({
      id: v.id,
      organizationId: v.organization_id,
      name: v.name,
      address: v.address,
    }))
    return { venues, error: null }
  }

  const { data, error } = await supabase
    .from('staff_venues')
    .select('venue_id, venues(id, organization_id, name, address)')
    .eq('profile_id', profile.id)

  if (error) {
    return { venues: [], error: error.message }
  }

  const venues = ((data ?? []) as StaffVenueJoinRow[])
    .map((row) => (Array.isArray(row.venues) ? row.venues[0] : row.venues))
    .filter((v): v is VenueRow => Boolean(v))
    .map((v) => ({
      id: v.id,
      organizationId: v.organization_id,
      name: v.name,
      address: v.address,
    }))

  return { venues, error: null }
}

export function useStaffZoneData(profile: UserProfile, enabled: boolean) {
  const [venues, setVenues] = useState<Venue[]>([])
  const [posts, setPosts] = useState<StaffPost[]>([])
  const [loadedScopeKey, setLoadedScopeKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const scopeKey = `${profile.id}:${profile.role}:${profile.organizationId}`
  const loading = enabled && loadedScopeKey !== scopeKey

  useEffect(() => {
    if (!enabled) return

    let cancelled = false

    async function fetchInitialData() {
      const venueResult = await loadAccessibleVenues(profile)
      if (cancelled) return

      if (venueResult.error) {
        setError(venueResult.error)
        setLoadedScopeKey(scopeKey)
        return
      }

      const { data: postsData, error: postsErr } = await supabase
        .from('posts')
        .select(
          'id, author_id, venue_id, title, content, is_announcement, created_at, profiles!posts_author_id_fkey(name, role)',
        )
        .eq('type', 'staff-zone')
        .order('created_at', { ascending: false })

      if (cancelled) return

      setVenues(venueResult.venues)

      if (postsErr) {
        setError(postsErr.message)
      } else {
        const mapped = ((postsData ?? []) as StaffPostRow[]).map((p) =>
          mapStaffPostRow(p),
        )
        setPosts(mapped)
        setError(null)
      }

      setLoadedScopeKey(scopeKey)
    }

    void fetchInitialData()

    return () => {
      cancelled = true
    }
  }, [enabled, profile, scopeKey])

  async function createPost(payload: {
    venueId: number | null
    title: string
    content: string
    isAnnouncement: boolean
  }) {
    setError(null)

    const { data, error: insertErr } = await supabase
      .from('posts')
      .insert({
        author_id: profile.id,
        venue_id: payload.venueId,
        type: 'staff-zone',
        target_family_id: null,
        title: payload.title,
        content: payload.content,
        is_announcement:
          profile.role === 'admin' ? payload.isAnnouncement : false,
      })
      .select(
        'id, author_id, venue_id, title, content, is_announcement, created_at, profiles!posts_author_id_fkey(name, role)',
      )
      .single()

    if (insertErr) {
      setError(insertErr.message)
      return false
    }

    if (data) {
      const newPost = mapStaffPostRow(
        data as StaffPostRow,
        profile.name,
        profile.role,
      )
      setPosts((prev) => [newPost, ...prev])
    }

    return true
  }

  return {
    venues,
    posts,
    loading,
    error,
    createPost,
  }
}
