import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
  Utensils,
  CheckCircle2,
  XCircle,
  LogOut,
  ShieldAlert,
  Baby,
  UserCheck,
  Phone,
} from 'lucide-react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type {
  AttendanceRecord,
  AttendanceStatus,
  AuthorisedPickup,
  Child,
  ChildStatus,
  PickupStatus,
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

interface AttendanceRow {
  id: number
  child_id: number
  date: string
  status: AttendanceStatus
  checked_in_by: string | null
}

interface AuthorisedPickupRow {
  id: number
  organization_id: number
  child_id: number
  submitted_by: string
  name: string
  relationship: string
  phone: string
  photo_url: string
  status: PickupStatus
}

function mapAttendanceRow(row: AttendanceRow): AttendanceRecord {
  return {
    id: row.id,
    childId: row.child_id,
    date: row.date,
    status: row.status,
    checkedInBy: row.checked_in_by,
  }
}

export default function VenueRoster() {
  const { venueId } = useParams<{ venueId: string }>()
  const { profile } = useUserProfile()
  const isStaffOrAdmin = profile.role === 'admin' || profile.role === 'staff'

  const numericVenueId = Number(venueId)

  const [venue, setVenue] = useState<Venue | null>(null)
  const [children, setChildren] = useState<Child[]>([])
  const [attendanceMap, setAttendanceMap] = useState<
    Record<number, AttendanceRecord>
  >({})
  const [pickupsByChild, setPickupsByChild] = useState<
    Record<number, AuthorisedPickup[]>
  >({})
  const [selectedDate, setSelectedDate] = useState<string>(
    () => new Date().toISOString().split('T')[0],
  )
  const [loading, setLoading] = useState(isStaffOrAdmin)
  const [savingChildId, setSavingChildId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const shiftDate = (days: number) => {
    const base = new Date(`${selectedDate}T12:00:00`)
    base.setDate(base.getDate() + days)
    setLoading(true)
    setSelectedDate(base.toISOString().split('T')[0])
  }

  useEffect(() => {
    if (!isStaffOrAdmin || Number.isNaN(numericVenueId)) {
      return
    }

    let cancelled = false

    async function fetchRoster() {
      const [venueRes, childrenRes] = await Promise.all([
        supabase
          .from('venues')
          .select('id, organization_id, name, address')
          .eq('id', numericVenueId)
          .single(),
        supabase
          .from('children')
          .select('*')
          .eq('venue_id', numericVenueId)
          .neq('status', 'pending')
          .order('name'),
      ])

      if (cancelled) return

      if (venueRes.error) {
        setError(`Could not load venue: ${venueRes.error.message}`)
        setLoading(false)
        return
      }

      if (venueRes.data) {
        setVenue({
          id: venueRes.data.id,
          organizationId: venueRes.data.organization_id,
          name: venueRes.data.name,
          address: venueRes.data.address,
        })
      }

      let mappedChildren: Child[] = []
      if (childrenRes.error) {
        setError(`Could not load roster: ${childrenRes.error.message}`)
      } else if (childrenRes.data) {
        const rows = childrenRes.data as ChildRow[]
        mappedChildren = rows.map((c) => ({
          id: c.id,
          parentId: c.parent_id,
          venueId: c.venue_id ?? numericVenueId,
          name: c.name,
          imageUrl: c.image_url,
          medicalNotes: c.medical_notes,
          dietaryRequirements: c.dietary_requirements,
          status: c.status ?? 'active',
        }))
        setChildren(mappedChildren)
      }

      const childIds = mappedChildren.map((c) => c.id)
      if (childIds.length > 0) {
        const [attRes, pickupsRes] = await Promise.all([
          supabase
            .from('attendance')
            .select('id, child_id, date, status, checked_in_by')
            .in('child_id', childIds)
            .eq('date', selectedDate),
          supabase
            .from('authorised_pickups')
            .select('*')
            .in('child_id', childIds)
            .eq('status', 'approved')
            .order('name'),
        ])

        if (cancelled) return

        if (!attRes.error && attRes.data) {
          const nextMap: Record<number, AttendanceRecord> = {}
          const attRows = attRes.data as AttendanceRow[]
          for (const row of attRows) {
            nextMap[row.child_id] = mapAttendanceRow(row)
          }
          setAttendanceMap(nextMap)
        }

        if (!pickupsRes.error && pickupsRes.data) {
          const pMap: Record<number, AuthorisedPickup[]> = {}
          for (const row of pickupsRes.data as AuthorisedPickupRow[]) {
            const mapped: AuthorisedPickup = {
              id: row.id,
              organizationId: row.organization_id,
              childId: row.child_id,
              submittedBy: row.submitted_by,
              name: row.name,
              relationship: row.relationship,
              phone: row.phone,
              photoUrl: row.photo_url,
              status: row.status,
            }
            if (!pMap[row.child_id]) {
              pMap[row.child_id] = []
            }
            pMap[row.child_id].push(mapped)
          }
          setPickupsByChild(pMap)
        }
      } else {
        setAttendanceMap({})
        setPickupsByChild({})
      }

      setError(null)
      setLoading(false)
    }

    void fetchRoster()

    return () => {
      cancelled = true
    }
  }, [isStaffOrAdmin, numericVenueId, selectedDate])

  async function handleSetAttendance(
    childId: number,
    status: AttendanceStatus,
  ) {
    setSavingChildId(childId)
    setError(null)

    const existing = attendanceMap[childId]

    if (existing?.id) {
      const { data, error: updErr } = await supabase
        .from('attendance')
        .update({ status, checked_in_by: profile.id })
        .eq('id', existing.id)
        .select('id, child_id, date, status, checked_in_by')
        .single()

      if (updErr) {
        setError(`Failed to update attendance: ${updErr.message}`)
      } else if (data) {
        const mapped = mapAttendanceRow(data as AttendanceRow)
        setAttendanceMap((prev) => ({
          ...prev,
          [childId]: mapped,
        }))
      }
    } else {
      const { data, error: insErr } = await supabase
        .from('attendance')
        .insert({
          child_id: childId,
          date: selectedDate,
          status,
          checked_in_by: profile.id,
        })
        .select('id, child_id, date, status, checked_in_by')
        .single()

      if (insErr) {
        setError(`Failed to mark attendance: ${insErr.message}`)
      } else if (data) {
        const mapped = mapAttendanceRow(data as AttendanceRow)
        setAttendanceMap((prev) => ({
          ...prev,
          [childId]: mapped,
        }))
      }
    }

    setSavingChildId(null)
  }

  if (!isStaffOrAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-400/35 bg-rose-950/60 p-6 text-center text-rose-200 shadow-lg">
        <ShieldAlert className="mx-auto mb-2 h-7 w-7 text-rose-300" />
        <h2 className="text-lg font-bold text-rose-200">Access Restricted</h2>
        <p className="mt-1 text-sm text-rose-200/80">
          Venue roll calls are only available to kaimahi (staff) and admins.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      {/* Top Bar & Date Controls */}
      <div className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 shadow-lg">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-forest-950/70 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:border-moss-400/50 hover:text-moss-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Venues
          </Link>

          <span className="text-xs font-bold tracking-wider text-moss-400 uppercase">
            Daily Roll Call
          </span>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <h2 className="text-xl font-bold text-moss-300 sm:text-2xl">
              {venue?.name || `Venue #${numericVenueId}`}
            </h2>
            <p className="mt-0.5 text-xs text-emerald-200/70 sm:text-sm">
              {venue?.address || 'Active roll & safety alerts'}
            </p>
          </div>

          {/* Date Selector */}
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-forest-950/85 p-1.5">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              aria-label="Previous day"
              className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-emerald-200 transition hover:bg-forest-800 hover:text-moss-300"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 px-1.5">
              <Calendar className="h-3.5 w-3.5 text-moss-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setLoading(true)
                  setSelectedDate(e.target.value)
                }}
                className="bg-transparent text-xs font-semibold text-moss-200 focus:outline-none sm:text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              aria-label="Next day"
              className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-emerald-200 transition hover:bg-forest-800 hover:text-moss-300"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/65 p-4 text-center text-sm font-semibold text-rose-200">
          {error}
        </div>
      )}

      {/* Roster List */}
      {loading ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
          Loading daily roster...
        </div>
      ) : children.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/80 p-6 text-center text-sm text-emerald-200/80">
          No active tamariki assigned to this venue yet.
        </div>
      ) : (
        <div className="grid gap-3.5">
          {children.map((child) => {
            const currentStatus = attendanceMap[child.id]?.status
            const isSaving = savingChildId === child.id
            const approvedPickups = pickupsByChild[child.id] ?? []

            return (
              <div
                key={child.id}
                className="rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-4 shadow-md sm:p-5"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex flex-col items-center gap-3.5 text-center sm:flex-row sm:text-left">
                    {child.imageUrl ? (
                      <img
                        src={child.imageUrl}
                        alt={child.name}
                        className="h-16 w-16 shrink-0 rounded-full border-2 border-moss-400/65 object-cover shadow-md"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-moss-400/35 bg-forest-950 text-moss-300">
                        <Baby className="h-7 w-7" />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <h3 className="text-lg font-bold text-moss-200">
                        {child.name}
                      </h3>

                      <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                        {child.medicalNotes && (
                          <p className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-950/60 px-2.5 py-1 text-xs font-semibold text-rose-200">
                            <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                            Medical: {child.medicalNotes}
                          </p>
                        )}

                        {child.dietaryRequirements && (
                          <p className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-950/60 px-2.5 py-1 text-xs font-semibold text-amber-200">
                            <Utensils className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                            Dietary: {child.dietaryRequirements}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Attendance Action Buttons */}
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSetAttendance(child.id, 'present')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        currentStatus === 'present'
                          ? 'bg-moss-500 text-forest-950 shadow-sm'
                          : 'border border-emerald-500/25 bg-forest-950/80 text-emerald-200 hover:border-moss-400/50 hover:text-moss-300'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Present
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSetAttendance(child.id, 'absent')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        currentStatus === 'absent'
                          ? 'bg-rose-500 text-white shadow-sm'
                          : 'border border-emerald-500/25 bg-forest-950/80 text-emerald-200 hover:border-rose-400/50 hover:text-rose-200'
                      }`}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Absent
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSetAttendance(child.id, 'picked-up')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        currentStatus === 'picked-up'
                          ? 'bg-sky-500 text-forest-950 shadow-sm'
                          : 'border border-emerald-500/25 bg-forest-950/80 text-emerald-200 hover:border-sky-400/50 hover:text-sky-200'
                      }`}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Picked Up
                    </button>
                  </div>
                </div>

                {/* Approved Authorised Pickups Bar for Staff Verification */}
                {approvedPickups.length > 0 && (
                  <div className="mt-3.5 border-t border-emerald-500/15 pt-3 text-left">
                    <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-sky-300 uppercase">
                      <UserCheck className="h-3.5 w-3.5" />
                      Authorised Pickups ({approvedPickups.length})
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {approvedPickups.map((pickup) => (
                        <div
                          key={pickup.id}
                          className="flex items-center gap-2.5 rounded-xl border border-sky-400/25 bg-forest-950/75 px-3 py-2"
                        >
                          <img
                            src={pickup.photoUrl}
                            alt={pickup.name}
                            className="h-11 w-11 shrink-0 rounded-full border border-sky-400/60 object-cover"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-moss-200">
                              {pickup.name}{' '}
                              <span className="font-normal text-sky-300">
                                ({pickup.relationship})
                              </span>
                            </div>
                            <div className="inline-flex items-center gap-1 text-[11px] text-emerald-200/80">
                              <Phone className="h-2.5 w-2.5 text-moss-400" />
                              {pickup.phone}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
