import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabaseClient'
import { uploadPhotoToStorage } from '../utils/storage'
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
  created_at: string
}

export function useWhanauData(
  userId: string,
  organizationId: number,
  todayStr: string,
) {
  const [children, setChildren] = useState<Child[]>([])
  const [venues, setVenues] = useState<Record<number, Venue>>({})
  const [orgVenues, setOrgVenues] = useState<Venue[]>([])
  const [attendanceMap, setAttendanceMap] = useState<
    Record<number, AttendanceRecord>
  >({})
  const [pickupsByChild, setPickupsByChild] = useState<
    Record<number, AuthorisedPickup[]>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [uploadingChildId, setUploadingChildId] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const triggerReload = () => setRefreshKey((k) => k + 1)

  useEffect(() => {
    let cancelled = false

    async function loadWhanauData() {
      const [childrenRes, allOrgVenuesRes] = await Promise.all([
        supabase
          .from('children')
          .select('*')
          .eq('parent_id', userId)
          .order('name'),
        supabase
          .from('venues')
          .select('id, organization_id, name, address')
          .eq('organization_id', organizationId)
          .order('name'),
      ])

      if (cancelled) return

      if (childrenRes.error) {
        setError(childrenRes.error.message)
        setLoading(false)
        return
      }

      const mappedOrgVenues: Venue[] = (
        (allOrgVenuesRes.data ?? []) as VenueRow[]
      ).map((v) => ({
        id: v.id,
        organizationId: v.organization_id,
        name: v.name,
        address: v.address,
      }))
      setOrgVenues(mappedOrgVenues)

      const vMap: Record<number, Venue> = {}
      for (const v of mappedOrgVenues) {
        vMap[v.id] = v
      }
      setVenues(vMap)

      const rows = (childrenRes.data ?? []) as ChildRow[]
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

      const childIds = mappedChildren.map((c) => c.id)
      if (childIds.length > 0) {
        const [attRes, pickupsRes] = await Promise.all([
          supabase
            .from('attendance')
            .select('id, child_id, date, status, checked_in_by')
            .in('child_id', childIds)
            .eq('date', todayStr),
          supabase
            .from('authorised_pickups')
            .select('*')
            .in('child_id', childIds)
            .order('created_at', { ascending: false }),
        ])

        if (cancelled) return

        if (attRes.data) {
          const aMap: Record<number, AttendanceRecord> = {}
          for (const row of attRes.data as AttendanceRow[]) {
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

        if (pickupsRes.data) {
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
              createdAt: row.created_at,
            }
            if (!pMap[row.child_id]) {
              pMap[row.child_id] = []
            }
            pMap[row.child_id].push(mapped)
          }
          setPickupsByChild(pMap)
        }
      }

      setError(null)
      setLoading(false)
    }

    void loadWhanauData()
    return () => {
      cancelled = true
    }
  }, [userId, organizationId, todayStr, refreshKey])

  async function updateChildPhoto(child: Child, file: File) {
    setUploadingChildId(child.id)
    setError(null)
    setSuccessMsg(null)

    const uploadedUrl = await uploadPhotoToStorage(
      file,
      'children',
      `${child.id}-${child.name}`,
      setError,
    )
    if (!uploadedUrl) {
      setUploadingChildId(null)
      return
    }

    const { error: updateErr } = await supabase
      .from('children')
      .update({ image_url: uploadedUrl })
      .eq('id', child.id)

    if (updateErr) {
      setError(`Could not save ${child.name}'s photo: ${updateErr.message}`)
    } else {
      setChildren((prev) =>
        prev.map((c) =>
          c.id === child.id ? { ...c, imageUrl: uploadedUrl } : c,
        ),
      )
      setSuccessMsg(`Updated photo for ${child.name}!`)
    }

    setUploadingChildId(null)
  }

  async function requestEnrolment(payload: {
    name: string
    venueId: number
    medicalNotes: string | null
    dietaryRequirements: string | null
    photoFile: File
  }) {
    setError(null)
    setSuccessMsg(null)

    const uploadedUrl = await uploadPhotoToStorage(
      payload.photoFile,
      'children',
      payload.name,
      setError,
    )
    if (!uploadedUrl) return false

    const { error: insertErr } = await supabase.from('children').insert({
      parent_id: userId,
      venue_id: payload.venueId,
      name: payload.name,
      image_url: uploadedUrl,
      medical_notes: payload.medicalNotes,
      dietary_requirements: payload.dietaryRequirements,
      status: 'pending',
    })

    if (insertErr) {
      setError(`Could not submit enrolment request: ${insertErr.message}`)
      return false
    }

    setSuccessMsg(
      `Enrolment request submitted for ${payload.name}! Your admin will review it shortly.`,
    )
    triggerReload()
    return true
  }

  async function addAuthorisedPickup(
    child: Child,
    payload: {
      name: string
      relationship: string
      phone: string
      photoFile: File
    },
  ) {
    setError(null)
    setSuccessMsg(null)

    const uploadedUrl = await uploadPhotoToStorage(
      payload.photoFile,
      'pickups',
      `${child.id}-${payload.name}`,
      setError,
    )
    if (!uploadedUrl) return false

    const { error: insertErr } = await supabase
      .from('authorised_pickups')
      .insert({
        organization_id: organizationId,
        child_id: child.id,
        submitted_by: userId,
        name: payload.name,
        relationship: payload.relationship,
        phone: payload.phone,
        photo_url: uploadedUrl,
        status: 'pending',
      })

    if (insertErr) {
      setError(`Could not submit authorised pickup: ${insertErr.message}`)
      return false
    }

    setSuccessMsg(
      `${payload.name} has been submitted for ${child.name} and is awaiting admin approval.`,
    )
    triggerReload()
    return true
  }

  async function removePickup(pickup: AuthorisedPickup) {
    setError(null)
    setSuccessMsg(null)

    const { error: delErr } = await supabase
      .from('authorised_pickups')
      .delete()
      .eq('id', pickup.id)

    if (delErr) {
      setError(`Could not remove ${pickup.name}: ${delErr.message}`)
    } else {
      setPickupsByChild((prev) => ({
        ...prev,
        [pickup.childId]: (prev[pickup.childId] ?? []).filter(
          (p) => p.id !== pickup.id,
        ),
      }))
      setSuccessMsg(`Removed ${pickup.name} from authorised pickups.`)
    }
  }

  return {
    children,
    venues,
    orgVenues,
    attendanceMap,
    pickupsByChild,
    loading,
    error,
    setError,
    successMsg,
    clearFeedback: () => {
      setError(null)
      setSuccessMsg(null)
    },
    uploadingChildId,
    updateChildPhoto,
    requestEnrolment,
    addAuthorisedPickup,
    removePickup,
  }
}
