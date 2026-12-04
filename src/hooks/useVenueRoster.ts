import { useEffect, useState } from 'react'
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

export function useVenueRoster(
  numericVenueId: number,
  selectedDate: string,
  userId: string,
  enabled: boolean,
) {
  const [venue, setVenue] = useState<Venue | null>(null)
  const [children, setChildren] = useState<Child[]>([])
  const [attendanceMap, setAttendanceMap] = useState<
    Record<number, AttendanceRecord>
  >({})
  const [pickupsByChild, setPickupsByChild] = useState<
    Record<number, AuthorisedPickup[]>
  >({})
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [savingChildId, setSavingChildId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const currentKey = `${numericVenueId}:${selectedDate}`
  const loading =
    enabled && !Number.isNaN(numericVenueId) && loadedKey !== currentKey

  useEffect(() => {
    if (!enabled || Number.isNaN(numericVenueId)) return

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
        setLoadedKey(currentKey)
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
          for (const row of attRes.data as AttendanceRow[]) {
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
      setLoadedKey(currentKey)
    }

    void fetchRoster()

    return () => {
      cancelled = true
    }
  }, [enabled, numericVenueId, selectedDate, currentKey])

  async function setAttendance(childId: number, status: AttendanceStatus) {
    setSavingChildId(childId)
    setError(null)

    const existing = attendanceMap[childId]

    if (existing?.id) {
      const { data, error: updErr } = await supabase
        .from('attendance')
        .update({ status, checked_in_by: userId })
        .eq('id', existing.id)
        .select('id, child_id, date, status, checked_in_by')
        .single()

      if (updErr) {
        setError(`Failed to update attendance: ${updErr.message}`)
      } else if (data) {
        const mapped = mapAttendanceRow(data as AttendanceRow)
        setAttendanceMap((prev) => ({ ...prev, [childId]: mapped }))
      }
    } else {
      const { data, error: insErr } = await supabase
        .from('attendance')
        .insert({
          child_id: childId,
          date: selectedDate,
          status,
          checked_in_by: userId,
        })
        .select('id, child_id, date, status, checked_in_by')
        .single()

      if (insErr) {
        setError(`Failed to mark attendance: ${insErr.message}`)
      } else if (data) {
        const mapped = mapAttendanceRow(data as AttendanceRow)
        setAttendanceMap((prev) => ({ ...prev, [childId]: mapped }))
      }
    }

    setSavingChildId(null)
  }

  return {
    venue,
    children,
    attendanceMap,
    pickupsByChild,
    loading,
    savingChildId,
    error,
    setAttendance,
  }
}
