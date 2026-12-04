import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { MapPin, ArrowRight, Building2 } from 'lucide-react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { Venue } from '../models/database'
import ParentDashboard from '../components/parent/ParentDashboard'

interface VenueRow {
  id: number
  organization_id: number
  name: string
  address: string | null
}

interface VenueJoinRow {
  venue_id: number | null
  venues: VenueRow | VenueRow[] | null
}

function unwrapVenue(venues: VenueRow | VenueRow[] | null): VenueRow | null {
  if (!venues) return null
  return Array.isArray(venues) ? (venues[0] ?? null) : venues
}

function mapVenueRow(v: VenueRow): Venue {
  return {
    id: v.id,
    organizationId: v.organization_id,
    name: v.name,
    address: v.address,
  }
}

export default function Home() {
  const { profile } = useUserProfile()
  const isStaffOrAdmin = profile.role === 'admin' || profile.role === 'staff'
  const [venues, setVenues] = useState<Venue[]>([])
  const [parentVenues, setParentVenues] = useState<Venue[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadDashboardData() {
      setLoading(true)
      setError(null)

      if (profile.role === 'admin') {
        const { data, error: fetchError } = await supabase
          .from('venues')
          .select('id, organization_id, name, address')
          .eq('organization_id', profile.organizationId)
          .order('name')

        if (cancelled) return

        if (fetchError) {
          setError(fetchError.message)
        } else if (data) {
          setVenues((data as VenueRow[]).map(mapVenueRow))
        }
      } else if (profile.role === 'staff') {
        const { data, error: fetchError } = await supabase
          .from('staff_venues')
          .select('venue_id, venues(id, organization_id, name, address)')
          .eq('profile_id', profile.id)

        if (cancelled) return

        if (fetchError) {
          setError(fetchError.message)
        } else if (data) {
          const mappedVenues = (data as VenueJoinRow[])
            .map((row) => unwrapVenue(row.venues))
            .filter((v): v is VenueRow => Boolean(v))
            .map(mapVenueRow)
            .sort((a, b) => a.name.localeCompare(b.name))
          setVenues(mappedVenues)
        }
      } else {
        const { data, error: fetchError } = await supabase
          .from('children')
          .select('venue_id, venues(id, organization_id, name, address)')
          .eq('parent_id', profile.id)
          .neq('status', 'pending')

        if (cancelled) return

        if (!fetchError && data) {
          const uniqueVenuesMap = new Map<number, Venue>()
          for (const row of data as VenueJoinRow[]) {
            const v = unwrapVenue(row.venues)
            if (v && !uniqueVenuesMap.has(v.id)) {
              uniqueVenuesMap.set(v.id, mapVenueRow(v))
            }
          }
          setParentVenues(Array.from(uniqueVenuesMap.values()))
        }
      }

      setLoading(false)
    }

    void loadDashboardData()

    return () => {
      cancelled = true
    }
  }, [profile.id, profile.organizationId, profile.role])

  const getContextPillLabel = () => {
    if (loading) {
      return profile.organizations?.name ?? 'Loading...'
    }

    if (profile.role === 'parent') {
      if (parentVenues.length === 0) {
        return profile.organizations?.name ?? 'Kintree Childcare Provider'
      }
      return parentVenues.map((v) => v.name).join(' • ')
    }

    if (venues.length === 0) {
      return profile.role === 'staff'
        ? 'No Site Assigned'
        : (profile.organizations?.name ?? 'All Sites')
    }

    if (venues.length === 1) {
      return venues[0].name
    }

    const names = venues.map((v) => v.name).join(' • ')
    return profile.role === 'admin' ? `All Sites (${names})` : names
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* Centred Welcome Banner */}
      <section className="rounded-2xl border border-emerald-400/30 bg-forest-800/90 p-6 text-center shadow-lg">
        <h2 className="text-2xl font-bold tracking-tight text-moss-300">
          Kia ora, {profile.name}
        </h2>
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-emerald-200/85 sm:text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-forest-950/75 px-3 py-1">
            <Building2 className="h-3.5 w-3.5 text-moss-400" />
            {getContextPillLabel()}
          </span>
          <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-forest-950/75 px-3 py-1 text-moss-300 uppercase">
            {profile.role}
          </span>
        </div>
      </section>

      {/* Role-Specific Dashboard Content */}
      {isStaffOrAdmin ? (
        <section className="flex flex-col gap-4">
          <h3 className="text-center text-lg font-bold tracking-tight text-moss-300 sm:text-left">
            {profile.role === 'admin'
              ? 'Admin Overview — Your Venues'
              : 'Staff Shift Overview — Assigned Venues'}
          </h3>

          {loading ? (
            <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
              Loading venues...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-400/35 bg-rose-950/60 p-5 text-center text-sm font-semibold text-rose-200">
              Error loading venues: {error}
            </div>
          ) : venues.length === 0 ? (
            <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
              {profile.role === 'staff'
                ? 'No sites have been assigned to your staff account yet. Ask an admin to assign your venue.'
                : 'No venues found for your organization yet.'}
            </div>
          ) : (
            <div className="grid gap-3.5">
              {venues.map((venue) => (
                <Link
                  key={venue.id}
                  to={`/venues/${venue.id}`}
                  className="group block rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-5 text-left shadow-md transition hover:border-moss-400/60 hover:bg-forest-700/80"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-base font-bold text-moss-200 group-hover:text-moss-300 sm:text-lg">
                        {venue.name}
                      </h4>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-200/70 sm:text-sm">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-moss-400" />
                        {venue.address || 'No address listed'}
                      </p>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-moss-400/35 bg-forest-950/75 px-3 py-2 text-xs font-bold text-moss-300 transition group-hover:border-moss-400 group-hover:bg-moss-500 group-hover:text-forest-950 sm:text-sm">
                      Open Roster
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : (
        <ParentDashboard />
      )}
    </div>
  )
}
