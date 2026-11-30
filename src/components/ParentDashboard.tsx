import { useEffect, useState } from 'react'
import {
  Baby,
  MapPin,
  HeartPulse,
  Utensils,
  CheckCircle2,
  XCircle,
  LogOut,
  Clock,
  Sparkles,
} from 'lucide-react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type {
  AttendanceRecord,
  AttendanceStatus,
  Child,
  ChildStatus,
  Venue,
} from '../models/database'

interface ChildRow {
  id: number
  parent_id: string
  venue_id: number | null
  name: string
  image_url: string | null
  medical_notes: string | null
  dietary_requirements: string | null
  status: ChildStatus | null
}

interface VenueRow {
  id: number
  organization_id: number
  name: string
  address: string | null
}

interface AttendanceRow {
  id: number
  child_id: number
  date: string
  status: AttendanceStatus
  checked_in_by: string | null
}

export default function ParentDashboard() {
  const { profile } = useUserProfile()
  const [children, setChildren] = useState<Child[]>([])
  const [venues, setVenues] = useState<Record<number, Venue>>({})
  const [attendanceMap, setAttendanceMap] = useState<
    Record<number, AttendanceRecord>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const todayStr = new Date().toISOString().split('T')[0]

  useEffect(() => {
    let cancelled = false

    async function loadWhanauData() {
      const { data: childrenData, error: childErr } = await supabase
        .from('children')
        .select('*')
        .eq('parent_id', profile.id)
        .order('name')

      if (cancelled) return

      if (childErr) {
        setError(childErr.message)
        setLoading(false)
        return
      }

      const rows = (childrenData ?? []) as ChildRow[]
      const mappedChildren: Child[] = rows.map((c) => ({
        id: c.id,
        parentId: c.parent_id,
        venueId: c.venue_id ?? 0,
        name: c.name,
        imageUrl: c.image_url,
        medicalNotes: c.medical_notes,
        dietaryRequirements: c.dietary_requirements,
        status: c.status ?? 'active',
      }))
      setChildren(mappedChildren)

      const venueIds = Array.from(
        new Set(mappedChildren.map((c) => c.venueId).filter((id) => id > 0)),
      )

      if (venueIds.length > 0) {
        const { data: venueData } = await supabase
          .from('venues')
          .select('id, organization_id, name, address')
          .in('id', venueIds)

        if (!cancelled && venueData) {
          const vMap: Record<number, Venue> = {}
          for (const v of venueData as VenueRow[]) {
            vMap[v.id] = {
              id: v.id,
              organizationId: v.organization_id,
              name: v.name,
              address: v.address,
            }
          }
          setVenues(vMap)
        }
      }

      const childIds = mappedChildren.map((c) => c.id)
      if (childIds.length > 0) {
        const { data: attData } = await supabase
          .from('attendance')
          .select('id, child_id, date, status, checked_in_by')
          .in('child_id', childIds)
          .eq('date', todayStr)

        if (!cancelled && attData) {
          const aMap: Record<number, AttendanceRecord> = {}
          for (const row of attData as AttendanceRow[]) {
            aMap[row.child_id] = {
              id: row.id,
              childId: row.child_id,
              date: row.date,
              status: row.status,
              checkedInBy: row.checked_in_by,
            }
          }
          setAttendanceMap(aMap)
        }
      }

      setError(null)
      setLoading(false)
    }

    void loadWhanauData()

    return () => {
      cancelled = true
    }
  }, [profile.id, todayStr])

  function renderAttendanceBadge(status?: AttendanceStatus) {
    switch (status) {
      case 'present':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-moss-400/40 bg-moss-500/20 px-3 py-1 text-xs font-bold text-moss-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Checked In
          </span>
        )
      case 'picked-up':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-950/70 px-3 py-1 text-xs font-bold text-sky-200">
            <LogOut className="h-3.5 w-3.5" />
            Picked Up
          </span>
        )
      case 'absent':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-950/70 px-3 py-1 text-xs font-bold text-rose-200">
            <XCircle className="h-3.5 w-3.5" />
            Marked Absent
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-950/60 px-3 py-1 text-xs font-bold text-amber-200">
            <Clock className="h-3.5 w-3.5" />
            Awaiting Check-In
          </span>
        )
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col items-center justify-between gap-1 text-center sm:flex-row sm:text-left">
        <h3 className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-moss-300">
          <Sparkles className="h-4 w-4 text-moss-400" />
          Whānau Dashboard — Tamariki
        </h3>
        <span className="text-xs font-semibold text-emerald-300/70">
          Today: {todayStr}
        </span>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
          Loading tamariki details...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/60 p-5 text-center text-sm font-semibold text-rose-200">
          {error}
        </div>
      ) : children.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/80 p-6 text-center text-sm text-emerald-200/80">
          No tamariki are linked to your profile yet. If you just submitted an
          enrolment request, your admin will review it shortly.
        </div>
      ) : (
        <div className="grid gap-4">
          {children.map((child) => {
            const venue = child.venueId ? venues[child.venueId] : undefined
            const todayRecord = attendanceMap[child.id]

            return (
              <article
                key={child.id}
                className="rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-5 shadow-md"
              >
                <div className="flex flex-col items-center justify-between gap-3 border-b border-emerald-500/15 pb-4 text-center sm:flex-row sm:text-left">
                  <div className="flex flex-col items-center gap-3 sm:flex-row">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-moss-400/35 bg-forest-950 text-moss-300">
                      <Baby className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        <h4 className="text-lg font-bold text-moss-200">
                          {child.name}
                        </h4>
                        {child.status === 'pending' && (
                          <span className="rounded-full border border-amber-400/40 bg-amber-950/70 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 uppercase">
                            Pending Approval
                          </span>
                        )}
                      </div>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-200/75 sm:text-sm">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-moss-400" />
                        {venue ? venue.name : 'Venue pending assignment'}
                      </p>
                    </div>
                  </div>

                  <div>{renderAttendanceBadge(todayRecord?.status)}</div>
                </div>

                {(child.medicalNotes || child.dietaryRequirements) && (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {child.medicalNotes && (
                      <div className="rounded-xl border border-rose-400/30 bg-rose-950/45 p-3 text-left text-xs text-rose-200 sm:text-sm">
                        <div className="mb-1 inline-flex items-center gap-1.5 font-bold text-rose-300">
                          <HeartPulse className="h-4 w-4 shrink-0" />
                          Medical Notes
                        </div>
                        <p className="text-rose-100/90">{child.medicalNotes}</p>
                      </div>
                    )}

                    {child.dietaryRequirements && (
                      <div className="rounded-xl border border-amber-400/30 bg-amber-950/45 p-3 text-left text-xs text-amber-200 sm:text-sm">
                        <div className="mb-1 inline-flex items-center gap-1.5 font-bold text-amber-300">
                          <Utensils className="h-4 w-4 shrink-0" />
                          Dietary Requirements
                        </div>
                        <p className="text-amber-100/90">
                          {child.dietaryRequirements}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
