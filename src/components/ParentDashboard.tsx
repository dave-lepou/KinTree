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
  Camera,
  Plus,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Phone,
  Trash2,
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

async function uploadPhotoToStorage(
  file: File,
  folder: 'children' | 'pickups',
  slug: string,
  onError: (msg: string) => void,
): Promise<string | null> {
  const ext = file.name.split('.').pop() || 'jpg'
  const safeSlug = slug.toLowerCase().replace(/[^a-z0-9]/g, '_')
  const filePath = `${folder}/${safeSlug}-${Date.now()}.${ext}`

  const { error: uploadErr } = await supabase.storage
    .from('profile-photos')
    .upload(filePath, file, { upsert: true })

  if (uploadErr) {
    onError(`Photo upload failed: ${uploadErr.message}`)
    return null
  }

  const { data: publicData } = supabase.storage
    .from('profile-photos')
    .getPublicUrl(filePath)

  return publicData.publicUrl
}

export default function ParentDashboard() {
  const { profile } = useUserProfile()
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
  const [refreshKey, setRefreshKey] = useState(0)

  // Per-child photo upload loading state
  const [uploadingChildId, setUploadingChildId] = useState<number | null>(null)

  // Request Tamaiti Enrolment form state
  const [enrolOpen, setEnrolOpen] = useState(false)
  const [newChildName, setNewChildName] = useState('')
  const [newVenueId, setNewVenueId] = useState<number | ''>('')
  const [newMedicalNotes, setNewMedicalNotes] = useState('')
  const [newDietary, setNewDietary] = useState('')
  const [newPhotoFile, setNewPhotoFile] = useState<File | null>(null)
  const [newPhotoPreview, setNewPhotoPreview] = useState<string | null>(null)
  const [submittingEnrol, setSubmittingEnrol] = useState(false)

  // Authorised Pickup form state (keyed by which childId form is open)
  const [activePickupChildId, setActivePickupChildId] = useState<number | null>(
    null,
  )
  const [pickupName, setPickupName] = useState('')
  const [pickupRelationship, setPickupRelationship] = useState('')
  const [pickupPhone, setPickupPhone] = useState('')
  const [pickupPhotoFile, setPickupPhotoFile] = useState<File | null>(null)
  const [pickupPhotoPreview, setPickupPhotoPreview] = useState<string | null>(
    null,
  )
  const [submittingPickup, setSubmittingPickup] = useState(false)

  const todayStr = new Date().toISOString().split('T')[0]

  useEffect(() => {
    let cancelled = false

    async function loadWhanauData() {
      const [childrenRes, allOrgVenuesRes] = await Promise.all([
        supabase
          .from('children')
          .select('*')
          .eq('parent_id', profile.id)
          .order('name'),
        supabase
          .from('venues')
          .select('id, organization_id, name, address')
          .eq('organization_id', profile.organizationId)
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
      if (mappedOrgVenues.length > 0) {
        setNewVenueId((prev) => (prev === '' ? mappedOrgVenues[0].id : prev))
      }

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
  }, [profile.id, profile.organizationId, todayStr, refreshKey])

  async function handleExistingChildPhotoUpload(
    child: Child,
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0]
    if (!file) return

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
    e.target.value = ''
  }

  async function handleRequestEnrolment(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    if (!newChildName.trim() || !newVenueId) return

    if (!newPhotoFile) {
      setError('A photo of your tamaiti is required to complete enrolment.')
      return
    }

    setSubmittingEnrol(true)

    const uploadedUrl = await uploadPhotoToStorage(
      newPhotoFile,
      'children',
      newChildName.trim(),
      setError,
    )
    if (!uploadedUrl) {
      setSubmittingEnrol(false)
      return
    }

    const { error: insertErr } = await supabase.from('children').insert({
      parent_id: profile.id,
      venue_id: Number(newVenueId),
      name: newChildName.trim(),
      image_url: uploadedUrl,
      medical_notes: newMedicalNotes.trim() || null,
      dietary_requirements: newDietary.trim() || null,
      status: 'pending',
    })

    if (insertErr) {
      setError(`Could not submit enrolment request: ${insertErr.message}`)
    } else {
      setSuccessMsg(
        `Enrolment request submitted for ${newChildName.trim()}! Your admin will review it shortly.`,
      )
      setNewChildName('')
      setNewMedicalNotes('')
      setNewDietary('')
      setNewPhotoFile(null)
      setNewPhotoPreview(null)
      setEnrolOpen(false)
      setRefreshKey((k) => k + 1)
    }

    setSubmittingEnrol(false)
  }

  function openPickupForm(childId: number) {
    setError(null)
    setSuccessMsg(null)
    if (activePickupChildId === childId) {
      setActivePickupChildId(null)
      return
    }
    setActivePickupChildId(childId)
    setPickupName('')
    setPickupRelationship('')
    setPickupPhone('')
    setPickupPhotoFile(null)
    setPickupPhotoPreview(null)
  }

  async function handleAddAuthorisedPickup(e: React.FormEvent, child: Child) {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    if (
      !pickupName.trim() ||
      !pickupRelationship.trim() ||
      !pickupPhone.trim()
    ) {
      return
    }

    if (!pickupPhotoFile) {
      setError(
        'A clear photo of the authorised pickup person is required for child safety verification.',
      )
      return
    }

    setSubmittingPickup(true)

    const uploadedUrl = await uploadPhotoToStorage(
      pickupPhotoFile,
      'pickups',
      `${child.id}-${pickupName.trim()}`,
      setError,
    )
    if (!uploadedUrl) {
      setSubmittingPickup(false)
      return
    }

    const { error: insertErr } = await supabase
      .from('authorised_pickups')
      .insert({
        organization_id: profile.organizationId,
        child_id: child.id,
        submitted_by: profile.id,
        name: pickupName.trim(),
        relationship: pickupRelationship.trim(),
        phone: pickupPhone.trim(),
        photo_url: uploadedUrl,
        status: 'pending',
      })

    if (insertErr) {
      setError(`Could not submit authorised pickup: ${insertErr.message}`)
    } else {
      setSuccessMsg(
        `${pickupName.trim()} has been submitted for ${child.name} and is awaiting admin approval.`,
      )
      setActivePickupChildId(null)
      setPickupName('')
      setPickupRelationship('')
      setPickupPhone('')
      setPickupPhotoFile(null)
      setPickupPhotoPreview(null)
      setRefreshKey((k) => k + 1)
    }

    setSubmittingPickup(false)
  }

  async function handleRemovePickup(pickup: AuthorisedPickup) {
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

  function renderPickupStatusBadge(status: PickupStatus) {
    if (status === 'approved') {
      return (
        <span className="rounded-full border border-moss-400/40 bg-moss-500/20 px-2 py-0.5 text-[10px] font-bold text-moss-300 uppercase">
          Approved
        </span>
      )
    }
    if (status === 'declined') {
      return (
        <span className="rounded-full border border-rose-400/40 bg-rose-950/75 px-2 py-0.5 text-[10px] font-bold text-rose-200 uppercase">
          Declined
        </span>
      )
    }
    return (
      <span className="rounded-full border border-amber-400/40 bg-amber-950/75 px-2 py-0.5 text-[10px] font-bold text-amber-200 uppercase">
        Pending Approval
      </span>
    )
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
        <h3 className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-moss-300">
          <Sparkles className="h-4 w-4 text-moss-400" />
          My Whānau — Tamariki
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-emerald-300/70">
            Today: {todayStr}
          </span>
          <button
            type="button"
            onClick={() => {
              setEnrolOpen((prev) => !prev)
              setError(null)
              setSuccessMsg(null)
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-3 py-1.5 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Enrol Tamaiti
            {enrolOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/65 px-4 py-3 text-center text-xs font-semibold text-rose-200 sm:text-sm">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="rounded-2xl border border-moss-400/40 bg-emerald-950/80 px-4 py-3 text-center text-xs font-semibold text-moss-200 sm:text-sm">
          {successMsg}
        </div>
      )}

      {/* Collapsible Parent Enrolment Request Form */}
      {enrolOpen && (
        <form
          onSubmit={handleRequestEnrolment}
          className="space-y-3.5 rounded-2xl border-2 border-moss-400/40 bg-forest-800/95 p-5 text-left shadow-lg"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-base font-bold text-moss-300">
              Request Tamaiti Enrolment
            </h4>
            <span className="text-[11px] font-semibold text-amber-300">
              Photo required
            </span>
          </div>

          {/* Mandatory Child Photo Picker */}
          <div className="flex items-center gap-3.5 rounded-xl border border-emerald-500/25 bg-forest-950/75 p-3">
            {newPhotoPreview ? (
              <img
                src={newPhotoPreview}
                alt="New tamaiti preview"
                className="h-14 w-14 shrink-0 rounded-full border-2 border-moss-400 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-900 text-amber-300">
                <Camera className="h-6 w-6" />
              </div>
            )}

            <div>
              <div className="text-xs font-bold text-moss-200">
                Tamaiti Photo *
              </div>
              <p className="text-[11px] text-emerald-200/70">
                Required for child safety and roll call identification.
              </p>
              <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-moss-400/40 bg-forest-900 px-2.5 py-1 text-xs font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-800">
                <Camera className="h-3.5 w-3.5" />
                {newPhotoPreview ? 'Change Photo' : 'Choose Photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    setNewPhotoFile(file)
                    setNewPhotoPreview(URL.createObjectURL(file))
                    setError(null)
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Tamaiti Full Name *
              </label>
              <input
                type="text"
                required
                value={newChildName}
                onChange={(e) => setNewChildName(e.target.value)}
                placeholder="e.g. Ariki Lepou"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Preferred Venue *
              </label>
              <select
                required
                value={newVenueId}
                onChange={(e) => setNewVenueId(Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
              >
                <option value="">-- Select Venue --</option>
                {orgVenues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Medical Notes
              </label>
              <input
                type="text"
                value={newMedicalNotes}
                onChange={(e) => setNewMedicalNotes(e.target.value)}
                placeholder="e.g. Inhaler in bag"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Dietary Requirements
              </label>
              <input
                type="text"
                value={newDietary}
                onChange={(e) => setNewDietary(e.target.value)}
                placeholder="e.g. No nuts, dairy-free"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEnrolOpen(false)}
              className="cursor-pointer rounded-xl border border-emerald-500/25 bg-forest-950/75 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-forest-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingEnrol || orgVenues.length === 0}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {submittingEnrol ? 'Submitting...' : 'Submit Enrolment'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
          Loading tamariki details...
        </div>
      ) : children.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/80 p-6 text-center text-sm text-emerald-200/80">
          No tamariki are linked to your profile yet. Click{' '}
          <strong className="text-moss-300">Enrol Tamaiti</strong> above to
          submit an enrolment request with a photo.
        </div>
      ) : (
        <div className="grid gap-4">
          {children.map((child) => {
            const venue = child.venueId ? venues[child.venueId] : undefined
            const todayRecord = attendanceMap[child.id]
            const isUploading = uploadingChildId === child.id
            const childPickups = pickupsByChild[child.id] ?? []
            const isPickupFormOpen = activePickupChildId === child.id

            return (
              <article
                key={child.id}
                className="rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-5 shadow-md"
              >
                <div className="flex flex-col items-center justify-between gap-3 border-b border-emerald-500/15 pb-4 text-center sm:flex-row sm:text-left">
                  <div className="flex flex-col items-center gap-3.5 sm:flex-row">
                    {child.imageUrl ? (
                      <img
                        src={child.imageUrl}
                        alt={child.name}
                        className="h-16 w-16 shrink-0 rounded-full border-2 border-moss-400/60 object-cover shadow-md"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-moss-400/35 bg-forest-950 text-moss-300">
                        <Baby className="h-7 w-7" />
                      </div>
                    )}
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
                      <div className="mt-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-moss-400/35 bg-forest-950/80 px-2.5 py-1 text-[11px] font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-900">
                          <Camera className="h-3 w-3 text-moss-400" />
                          {isUploading
                            ? 'Uploading...'
                            : child.imageUrl
                              ? 'Change Photo'
                              : 'Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isUploading}
                            onChange={(e) =>
                              handleExistingChildPhotoUpload(child, e)
                            }
                            className="hidden"
                          />
                        </label>
                      </div>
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

                {/* Authorised Pickups Section */}
                <div className="mt-4 border-t border-emerald-500/15 pt-4 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-moss-300 uppercase">
                      <UserCheck className="h-4 w-4 text-moss-400" />
                      Authorised Pickups ({childPickups.length})
                    </div>

                    <button
                      type="button"
                      onClick={() => openPickupForm(child.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-moss-400/40 bg-forest-950/80 px-2.5 py-1 text-xs font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-900"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {isPickupFormOpen ? 'Close' : 'Add Authorised Pickup'}
                    </button>
                  </div>

                  {/* Add Authorised Pickup Form */}
                  {isPickupFormOpen && (
                    <form
                      onSubmit={(e) => handleAddAuthorisedPickup(e, child)}
                      className="mt-3 space-y-3 rounded-xl border border-moss-400/35 bg-forest-950/80 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-moss-200">
                          Nominate Authorised Pickup for {child.name}
                        </span>
                        <span className="text-[11px] font-semibold text-amber-300">
                          Admin approval required
                        </span>
                      </div>

                      <div className="flex items-center gap-3 rounded-lg border border-emerald-500/20 bg-forest-900/70 p-2.5">
                        {pickupPhotoPreview ? (
                          <img
                            src={pickupPhotoPreview}
                            alt="Pickup person preview"
                            className="h-12 w-12 shrink-0 rounded-full border-2 border-moss-400 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-950 text-amber-300">
                            <Camera className="h-5 w-5" />
                          </div>
                        )}
                        <div>
                          <div className="text-xs font-bold text-moss-200">
                            Pickup Person Photo *
                          </div>
                          <p className="text-[11px] text-emerald-200/70">
                            Required so kaimahi can verify identity at pick-up.
                          </p>
                          <label className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-md border border-moss-400/40 bg-forest-950 px-2 py-0.5 text-[11px] font-bold text-moss-300 hover:border-moss-400">
                            <Camera className="h-3 w-3" />
                            {pickupPhotoPreview
                              ? 'Change Photo'
                              : 'Choose Photo'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (!file) return
                                setPickupPhotoFile(file)
                                setPickupPhotoPreview(URL.createObjectURL(file))
                                setError(null)
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-emerald-200">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={pickupName}
                            onChange={(e) => setPickupName(e.target.value)}
                            placeholder="e.g. Aunty Mere"
                            className="w-full rounded-lg border border-emerald-500/30 bg-forest-900 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-emerald-200">
                            Relationship *
                          </label>
                          <input
                            type="text"
                            required
                            value={pickupRelationship}
                            onChange={(e) =>
                              setPickupRelationship(e.target.value)
                            }
                            placeholder="e.g. Grandmother / Uncle"
                            className="w-full rounded-lg border border-emerald-500/30 bg-forest-900 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-emerald-200">
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            required
                            value={pickupPhone}
                            onChange={(e) => setPickupPhone(e.target.value)}
                            placeholder="e.g. 021 123 4567"
                            className="w-full rounded-lg border border-emerald-500/30 bg-forest-900 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setActivePickupChildId(null)}
                          className="cursor-pointer rounded-lg border border-emerald-500/25 bg-forest-900 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submittingPickup}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-moss-500 px-3.5 py-1.5 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          {submittingPickup
                            ? 'Submitting...'
                            : 'Submit for Approval'}
                        </button>
                      </div>
                    </form>
                  )}

                  {childPickups.length === 0 ? (
                    <p className="mt-2 text-xs text-emerald-200/65">
                      No additional authorised pickup people listed yet.
                    </p>
                  ) : (
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      {childPickups.map((pickup) => (
                        <div
                          key={pickup.id}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-emerald-500/20 bg-forest-950/70 p-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={pickup.photoUrl}
                              alt={pickup.name}
                              className="h-11 w-11 shrink-0 rounded-full border border-moss-400/60 object-cover"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-xs font-bold text-moss-200">
                                  {pickup.name}
                                </span>
                                {renderPickupStatusBadge(pickup.status)}
                              </div>
                              <div className="text-[11px] text-emerald-200/75">
                                {pickup.relationship}
                              </div>
                              <div className="inline-flex items-center gap-1 text-[11px] text-emerald-300/75">
                                <Phone className="h-2.5 w-2.5 text-moss-400" />
                                {pickup.phone}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemovePickup(pickup)}
                            title="Remove authorised pickup"
                            className="shrink-0 cursor-pointer rounded-lg border border-rose-400/30 bg-rose-950/50 p-1.5 text-rose-200 transition hover:bg-rose-900/70"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
