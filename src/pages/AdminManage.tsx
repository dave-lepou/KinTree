import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  CheckCircle2,
  XCircle,
  KeyRound,
  Users,
  UserCheck,
  MapPin,
  Baby,
  Pencil,
  Plus,
  Building2,
  HeartPulse,
  Utensils,
  Save,
  X,
  ChevronDown,
  ChevronRight,
  Search,
  Camera,
  Phone,
} from 'lucide-react'
import { supabase } from '../utils/supabaseClient'
import type {
  AuthorisedPickup,
  Child,
  UserProfile,
  UserRole,
  Venue,
} from '../models/database'

interface OutletContextType {
  profile: UserProfile
}

async function uploadChildPhoto(
  file: File,
  labelSlug: string,
  onError: (msg: string) => void,
): Promise<string | null> {
  const ext = file.name.split('.').pop() || 'jpg'
  const cleanSlug = labelSlug.toLowerCase().replace(/[^a-z0-9]/g, '_')
  const filePath = `children/${cleanSlug}-${Date.now()}.${ext}`

  const { error: uploadErr } = await supabase.storage
    .from('profile-photos')
    .upload(filePath, file, { upsert: true })

  if (uploadErr) {
    onError(`Child photo upload failed: ${uploadErr.message}`)
    return null
  }

  const { data: publicData } = supabase.storage
    .from('profile-photos')
    .getPublicUrl(filePath)

  return publicData.publicUrl
}

export default function AdminManage() {
  const { profile } = useOutletContext<OutletContextType>()
  const isAdmin = profile.role === 'admin'

  const [venues, setVenues] = useState<Venue[]>([])
  const [members, setMembers] = useState<UserProfile[]>([])
  const [staffVenueMap, setStaffVenueMap] = useState<Record<string, number[]>>(
    {},
  )
  const [children, setChildren] = useState<Child[]>([])
  const [pickups, setPickups] = useState<AuthorisedPickup[]>([])

  // Invite Codes
  const [inviteCode, setInviteCode] = useState<string>('')
  const [staffInviteCode, setStaffInviteCode] = useState<string>('')
  const [savingCodes, setSavingCodes] = useState(false)

  // Accordion & Search UI State
  const [kaimahiOpen, setKaimahiOpen] = useState(true)
  const [whanauOpen, setWhanauOpen] = useState(false)
  const [whanauSearch, setWhanauSearch] = useState('')

  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null)
  const [loading, setLoading] = useState(isAdmin)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  // New Child Form State
  const [childName, setChildName] = useState('')
  const [selectedVenueId, setSelectedVenueId] = useState<number | ''>('')
  const [selectedParentId, setSelectedParentId] = useState<string>('')
  const [medicalNotes, setMedicalNotes] = useState('')
  const [dietaryRequirements, setDietaryRequirements] = useState('')
  const [childPhotoFile, setChildPhotoFile] = useState<File | null>(null)
  const [childPhotoPreview, setChildPhotoPreview] = useState<string | null>(
    null,
  )
  const [submittingChild, setSubmittingChild] = useState(false)

  // Editing Child State
  const [editingChildId, setEditingChildId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editVenueId, setEditVenueId] = useState<number | ''>('')
  const [editParentId, setEditParentId] = useState<string>('')
  const [editMedical, setEditMedical] = useState('')
  const [editDietary, setEditDietary] = useState('')
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null)
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)

  // New Venue Form State
  const [venueName, setVenueName] = useState('')
  const [venueAddress, setVenueAddress] = useState('')
  const [submittingVenue, setSubmittingVenue] = useState(false)

  useEffect(() => {
    if (!isAdmin) return

    let cancelled = false

    async function loadAdminData() {
      const [
        orgRes,
        venuesRes,
        profilesRes,
        childrenRes,
        staffVenuesRes,
        pickupsRes,
      ] = await Promise.all([
        supabase
          .from('organizations')
          .select('invite_code, staff_invite_code')
          .eq('id', profile.organizationId)
          .single(),
        supabase
          .from('venues')
          .select('*')
          .eq('organization_id', profile.organizationId)
          .order('name'),
        supabase
          .from('profiles')
          .select('*')
          .eq('organization_id', profile.organizationId)
          .order('name'),
        supabase.from('children').select('*').order('name'),
        supabase.from('staff_venues').select('profile_id, venue_id'),
        supabase
          .from('authorised_pickups')
          .select('*')
          .eq('organization_id', profile.organizationId)
          .order('created_at', { ascending: false }),
      ])

      if (cancelled) return

      if (orgRes.data?.invite_code) {
        setInviteCode(orgRes.data.invite_code)
      }
      if (orgRes.data?.staff_invite_code) {
        setStaffInviteCode(orgRes.data.staff_invite_code)
      }

      if (venuesRes.error) {
        setError(`Venues error: ${venuesRes.error.message}`)
      } else if (venuesRes.data) {
        const mappedVenues: Venue[] = venuesRes.data.map((v) => ({
          id: v.id,
          organizationId: v.organization_id,
          name: v.name,
          address: v.address,
        }))
        setVenues(mappedVenues)
        if (mappedVenues.length > 0) {
          setSelectedVenueId((prev) =>
            prev === '' ? mappedVenues[0].id : prev,
          )
        }
      }

      if (profilesRes.error) {
        setError(`Members error: ${profilesRes.error.message}`)
      } else if (profilesRes.data) {
        const mappedMembers: UserProfile[] = profilesRes.data.map((p) => ({
          id: p.id,
          organizationId: p.organization_id,
          role: p.role,
          name: p.name,
          email: p.email,
          avatarUrl: p.avatar_url,
          phone: p.phone,
          address: p.address,
          altContacts: p.alt_contacts,
          bio: p.bio,
        }))
        setMembers(mappedMembers)
      }

      if (!staffVenuesRes.error && staffVenuesRes.data) {
        const nextMap: Record<string, number[]> = {}
        staffVenuesRes.data.forEach(
          (row: { profile_id: string; venue_id: number }) => {
            if (!nextMap[row.profile_id]) nextMap[row.profile_id] = []
            nextMap[row.profile_id].push(row.venue_id)
          },
        )
        setStaffVenueMap(nextMap)
      }

      if (childrenRes.error) {
        setError(`Children error: ${childrenRes.error.message}`)
      } else if (childrenRes.data) {
        const mappedChildren: Child[] = childrenRes.data.map((c) => ({
          id: c.id,
          parentId: c.parent_id,
          venueId: c.venue_id,
          name: c.name,
          imageUrl: c.image_url,
          medicalNotes: c.medical_notes,
          dietaryRequirements: c.dietary_requirements,
          status: c.status || 'active',
        }))
        setChildren(mappedChildren)
      }

      if (!pickupsRes.error && pickupsRes.data) {
        const mappedPickups: AuthorisedPickup[] = pickupsRes.data.map((p) => ({
          id: p.id,
          organizationId: p.organization_id,
          childId: p.child_id,
          submittedBy: p.submitted_by,
          name: p.name,
          relationship: p.relationship,
          phone: p.phone,
          photoUrl: p.photo_url,
          status: p.status,
          createdAt: p.created_at,
        }))
        setPickups(mappedPickups)
      }

      setLoading(false)
    }

    void loadAdminData()

    return () => {
      cancelled = true
    }
  }, [isAdmin, profile.organizationId, refreshKey])

  const triggerReload = () => setRefreshKey((k) => k + 1)

  async function handleRoleChange(member: UserProfile, newRole: UserRole) {
    if (member.id === profile.id) return
    if (newRole !== 'staff' && newRole !== 'admin') return

    setUpdatingRoleId(member.id)
    setError(null)
    setSuccessMsg(null)

    const { error: roleError } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', member.id)

    if (roleError) {
      setError(`Failed to update role for ${member.name}: ${roleError.message}`)
    } else {
      setSuccessMsg(`${member.name}'s role is now ${newRole.toUpperCase()}.`)
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, role: newRole } : m)),
      )
    }

    setUpdatingRoleId(null)
  }

  async function handleToggleStaffVenue(memberId: string, venueId: number) {
    setError(null)
    setSuccessMsg(null)

    const currentIds = staffVenueMap[memberId] || []
    const isAssigned = currentIds.includes(venueId)

    if (isAssigned) {
      const { error: delErr } = await supabase
        .from('staff_venues')
        .delete()
        .eq('profile_id', memberId)
        .eq('venue_id', venueId)

      if (delErr) {
        setError(`Could not remove venue assignment: ${delErr.message}`)
        return
      }

      setStaffVenueMap((prev) => ({
        ...prev,
        [memberId]: (prev[memberId] || []).filter((id) => id !== venueId),
      }))
      setSuccessMsg('Updated staff site assignment.')
    } else {
      const { error: insErr } = await supabase
        .from('staff_venues')
        .insert({ profile_id: memberId, venue_id: venueId })

      if (insErr) {
        setError(`Could not assign venue: ${insErr.message}`)
        return
      }

      setStaffVenueMap((prev) => ({
        ...prev,
        [memberId]: [...(prev[memberId] || []), venueId],
      }))
      setSuccessMsg('Assigned staff member to site.')
    }
  }

  async function handleUpdateInviteCodes(e: React.FormEvent) {
    e.preventDefault()
    if (!inviteCode.trim() || !staffInviteCode.trim()) return

    const formattedWhanau = inviteCode.trim().toUpperCase()
    const formattedStaff = staffInviteCode.trim().toUpperCase()

    if (formattedWhanau === formattedStaff) {
      setError(
        'Whānau and Kaimahi invite codes must be different to protect role access.',
      )
      return
    }

    setSavingCodes(true)
    setError(null)
    setSuccessMsg(null)

    const { error: codeError } = await supabase
      .from('organizations')
      .update({
        invite_code: formattedWhanau,
        staff_invite_code: formattedStaff,
      })
      .eq('id', profile.organizationId)

    if (codeError) {
      setError(`Failed to update invite codes: ${codeError.message}`)
    } else {
      setInviteCode(formattedWhanau)
      setStaffInviteCode(formattedStaff)
      setSuccessMsg(
        `Invite codes updated — Whānau: "${formattedWhanau}" • Kaimahi: "${formattedStaff}".`,
      )
    }
    setSavingCodes(false)
  }

  async function handleApproveEnrolment(child: Child) {
    setError(null)
    setSuccessMsg(null)

    const { error: approveError } = await supabase
      .from('children')
      .update({ status: 'active' })
      .eq('id', child.id)

    if (approveError) {
      setError(`Failed to approve enrolment: ${approveError.message}`)
    } else {
      setSuccessMsg(
        `${child.name} has been approved and added to the active roll!`,
      )
      triggerReload()
    }
  }

  async function handleDeclineEnrolment(child: Child) {
    setError(null)
    setSuccessMsg(null)

    const { error: deleteError } = await supabase
      .from('children')
      .delete()
      .eq('id', child.id)

    if (deleteError) {
      setError(`Failed to decline enrolment: ${deleteError.message}`)
    } else {
      setSuccessMsg(`Enrolment request for ${child.name} was removed.`)
      triggerReload()
    }
  }

  async function handleApprovePickup(pickup: AuthorisedPickup) {
    setError(null)
    setSuccessMsg(null)

    const { error: approveErr } = await supabase
      .from('authorised_pickups')
      .update({ status: 'approved' })
      .eq('id', pickup.id)

    if (approveErr) {
      setError(`Failed to approve authorised pickup: ${approveErr.message}`)
    } else {
      setSuccessMsg(
        `${pickup.name} is now approved for pick-ups and visible to all kaimahi!`,
      )
      triggerReload()
    }
  }

  async function handleDeclinePickup(pickup: AuthorisedPickup) {
    setError(null)
    setSuccessMsg(null)

    const { error: declineErr } = await supabase
      .from('authorised_pickups')
      .update({ status: 'declined' })
      .eq('id', pickup.id)

    if (declineErr) {
      setError(`Failed to decline authorised pickup: ${declineErr.message}`)
    } else {
      setSuccessMsg(`Authorised pickup request for ${pickup.name} declined.`)
      triggerReload()
    }
  }

  async function handleEnrolChild(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    if (!childName.trim() || !selectedVenueId) return

    if (!childPhotoFile) {
      setError('A photo of the tamaiti is required to complete enrolment.')
      return
    }

    setSubmittingChild(true)

    const uploadedUrl = await uploadChildPhoto(
      childPhotoFile,
      childName.trim(),
      setError,
    )
    if (!uploadedUrl) {
      setSubmittingChild(false)
      return
    }

    const { error: insertError } = await supabase.from('children').insert({
      name: childName.trim(),
      venue_id: Number(selectedVenueId),
      parent_id: selectedParentId || null,
      image_url: uploadedUrl,
      medical_notes: medicalNotes.trim() || null,
      dietary_requirements: dietaryRequirements.trim() || null,
      status: 'active',
    })

    if (insertError) {
      setError(`Failed to enrol child: ${insertError.message}`)
    } else {
      setSuccessMsg(`${childName.trim()} has been enrolled with photo!`)
      setChildName('')
      setSelectedParentId('')
      setMedicalNotes('')
      setDietaryRequirements('')
      setChildPhotoFile(null)
      setChildPhotoPreview(null)
      triggerReload()
    }

    setSubmittingChild(false)
  }

  function startEditingChild(child: Child) {
    setEditingChildId(child.id)
    setEditName(child.name)
    setEditVenueId(child.venueId || '')
    setEditParentId(child.parentId || '')
    setEditMedical(child.medicalNotes || '')
    setEditDietary(child.dietaryRequirements || '')
    setEditPhotoFile(null)
    setEditPhotoPreview(child.imageUrl || null)
    setSuccessMsg(null)
    setError(null)
  }

  async function handleSaveChildEdit(child: Child) {
    if (!editName.trim() || !editVenueId) return

    if (!child.imageUrl && !editPhotoFile) {
      setError('A photo of the tamaiti is required before saving.')
      return
    }

    setSavingEdit(true)
    setError(null)

    let finalImageUrl = child.imageUrl
    if (editPhotoFile) {
      const uploadedUrl = await uploadChildPhoto(
        editPhotoFile,
        editName.trim(),
        setError,
      )
      if (!uploadedUrl) {
        setSavingEdit(false)
        return
      }
      finalImageUrl = uploadedUrl
    }

    const { error: updateError } = await supabase
      .from('children')
      .update({
        name: editName.trim(),
        venue_id: Number(editVenueId),
        parent_id: editParentId || null,
        image_url: finalImageUrl,
        medical_notes: editMedical.trim() || null,
        dietary_requirements: editDietary.trim() || null,
      })
      .eq('id', child.id)

    if (updateError) {
      setError(`Failed to update child: ${updateError.message}`)
    } else {
      setEditingChildId(null)
      setEditPhotoFile(null)
      setSuccessMsg('Tamaiti details & photo updated.')
      triggerReload()
    }
    setSavingEdit(false)
  }

  async function handleAddVenue(e: React.FormEvent) {
    e.preventDefault()
    if (!venueName.trim()) return

    setSubmittingVenue(true)
    setError(null)
    setSuccessMsg(null)

    const { error: venueError } = await supabase.from('venues').insert({
      organization_id: profile.organizationId,
      name: venueName.trim(),
      address: venueAddress.trim() || null,
    })

    if (venueError) {
      setError(`Failed to add venue: ${venueError.message}`)
    } else {
      setSuccessMsg(`Venue "${venueName.trim()}" added!`)
      setVenueName('')
      setVenueAddress('')
      triggerReload()
    }

    setSubmittingVenue(false)
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-400/35 bg-rose-950/60 p-6 text-center text-rose-200 shadow-lg">
        <ShieldAlert className="mx-auto mb-2 h-7 w-7 text-rose-300" />
        <h2 className="text-lg font-bold text-rose-200">Access Restricted</h2>
        <p className="mt-1 text-sm text-rose-200/80">
          Only organisation administrators can access this page.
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
        Loading administration tools...
      </div>
    )
  }

  const kaimahiMembers = members.filter(
    (m) => m.role === 'staff' || m.role === 'admin',
  )
  const parents = members.filter((m) => m.role === 'parent')
  const pendingChildren = children.filter((c) => c.status === 'pending')
  const activeChildren = children.filter((c) => c.status !== 'pending')
  const pendingPickups = pickups.filter((p) => p.status === 'pending')

  const filteredParents = parents.filter((parent) => {
    const q = whanauSearch.trim().toLowerCase()
    if (!q) return true
    const linkedKids = children.filter((c) => c.parentId === parent.id)
    const kidMatch = linkedKids.some((c) => c.name.toLowerCase().includes(q))
    return (
      parent.name.toLowerCase().includes(q) ||
      parent.email.toLowerCase().includes(q) ||
      kidMatch
    )
  })

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-center shadow-lg sm:text-left">
        <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-moss-300">
          <ShieldCheck className="h-5 w-5 text-moss-400" />
          Admin Management
        </h2>
        <p className="mt-1 text-xs text-emerald-200/75 sm:text-sm">
          Approve whānau enrolments &amp; authorised pickups, manage kaimahi
          roles &amp; site assignments, and configure venues for{' '}
          <strong className="text-moss-200">
            {profile.organizations?.name}
          </strong>
          .
        </p>
      </section>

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

      {/* SECTION 0A: PENDING ENROLMENT APPROVALS */}
      {pendingChildren.length > 0 && (
        <section className="rounded-2xl border-2 border-amber-400/50 bg-forest-800/95 p-5 shadow-lg">
          <h3 className="mb-3.5 inline-flex items-center gap-2 text-base font-bold text-amber-300 sm:text-lg">
            <Clock className="h-5 w-5" />
            Pending Whānau Enrolment Requests ({pendingChildren.length})
          </h3>
          <div className="flex flex-col gap-3">
            {pendingChildren.map((child) => {
              const venue = venues.find((v) => v.id === child.venueId)
              const parent = members.find((m) => m.id === child.parentId)

              return (
                <div
                  key={child.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-amber-400/30 bg-forest-950/80 p-4 text-left sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    {child.imageUrl ? (
                      <img
                        src={child.imageUrl}
                        alt={child.name}
                        className="h-14 w-14 shrink-0 rounded-full border-2 border-moss-400/60 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-amber-400/40 bg-forest-900 text-amber-300">
                        <Baby className="h-6 w-6" />
                      </div>
                    )}

                    <div className="space-y-1">
                      <strong className="text-base font-bold text-moss-200">
                        {child.name}
                      </strong>
                      <p className="text-xs text-emerald-200/80 sm:text-sm">
                        <span className="font-semibold text-moss-300">
                          Requested Venue:
                        </span>{' '}
                        {venue?.name || 'Unknown'} •{' '}
                        <span className="font-semibold text-moss-300">
                          Parent:
                        </span>{' '}
                        {parent
                          ? `${parent.name} (${parent.email})`
                          : 'Unknown'}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {child.medicalNotes && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-950/60 px-2.5 py-0.5 text-xs font-semibold text-rose-200">
                            <HeartPulse className="h-3.5 w-3.5 text-rose-300" />
                            Medical: {child.medicalNotes}
                          </span>
                        )}
                        {child.dietaryRequirements && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-950/60 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                            <Utensils className="h-3.5 w-3.5 text-amber-300" />
                            Dietary: {child.dietaryRequirements}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => handleApproveEnrolment(child)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-3.5 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineEnrolment(child)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-950/70 px-3.5 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-900/80"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* SECTION 0B: PENDING AUTHORISED PICKUPS */}
      {pendingPickups.length > 0 && (
        <section className="rounded-2xl border-2 border-sky-400/45 bg-forest-800/95 p-5 shadow-lg">
          <h3 className="mb-3.5 inline-flex items-center gap-2 text-base font-bold text-sky-300 sm:text-lg">
            <UserCheck className="h-5 w-5" />
            Pending Authorised Pickup Requests ({pendingPickups.length})
          </h3>
          <div className="flex flex-col gap-3">
            {pendingPickups.map((pickup) => {
              const child = children.find((c) => c.id === pickup.childId)
              const submitter = members.find((m) => m.id === pickup.submittedBy)

              return (
                <div
                  key={pickup.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-sky-400/30 bg-forest-950/80 p-4 text-left sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    <img
                      src={pickup.photoUrl}
                      alt={pickup.name}
                      className="h-14 w-14 shrink-0 rounded-full border-2 border-sky-400/70 object-cover shadow-sm"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-base font-bold text-moss-200">
                          {pickup.name}
                        </strong>
                        <span className="rounded-full border border-sky-400/35 bg-sky-950/75 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                          {pickup.relationship}
                        </span>
                      </div>

                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200/85">
                        <Phone className="h-3.5 w-3.5 text-moss-400" />
                        {pickup.phone}
                      </p>

                      <p className="text-xs text-emerald-200/75">
                        <span className="font-semibold text-moss-300">
                          For Tamaiti:
                        </span>{' '}
                        {child?.name || `Child #${pickup.childId}`} •{' '}
                        <span className="font-semibold text-moss-300">
                          Submitted by:
                        </span>{' '}
                        {submitter
                          ? `${submitter.name} (${submitter.email})`
                          : 'Parent'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprovePickup(pickup)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-3.5 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclinePickup(pickup)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-950/70 px-3.5 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-900/80"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* SECTION 1: ORGANISATION INVITE CODES (WHĀNAU & KAIMAHI) */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-left shadow-lg">
        <h3 className="inline-flex items-center gap-2 text-base font-bold text-moss-300">
          <KeyRound className="h-4 w-4 text-moss-400" />
          Registration Invite Codes
        </h3>
        <p className="mt-1 mb-4 text-xs text-emerald-200/75 sm:text-sm">
          Use separate codes so parents register as{' '}
          <strong className="text-moss-200">Whānau</strong> and new team members
          onboard directly as{' '}
          <strong className="text-moss-200">Kaimahi / Staff</strong>.
        </p>
        <form onSubmit={handleUpdateInviteCodes} className="space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Whānau / Parent Invite Code *
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="e.g. KINTREE2026"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm font-bold tracking-wider text-moss-200 uppercase placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Kaimahi / Staff Invite Code *
              </label>
              <input
                type="text"
                required
                value={staffInviteCode}
                onChange={(e) => setStaffInviteCode(e.target.value)}
                placeholder="e.g. KAIMAHI2026"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm font-bold tracking-wider text-moss-200 uppercase placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingCodes}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {savingCodes ? 'Saving...' : 'Save Invite Codes'}
          </button>
        </form>
      </section>

      {/* SECTION 2A: KAIMAHI & ADMINS (COLLAPSIBLE ACCORDION) */}
      <section className="overflow-hidden rounded-2xl border border-emerald-500/25 bg-forest-800/90 shadow-lg">
        <button
          type="button"
          onClick={() => setKaimahiOpen((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 p-5 text-left transition hover:bg-forest-800"
        >
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-5 w-5 text-moss-400" />
            <div>
              <h3 className="text-base font-bold text-moss-300">
                Kaimahi &amp; Admins ({kaimahiMembers.length})
              </h3>
              <p className="text-xs text-emerald-200/70">
                Promote kaimahi to Admin and assign site roll permissions
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/25 bg-forest-950/75 px-2.5 py-1 text-xs font-semibold text-moss-200">
            {kaimahiOpen ? (
              <>
                Hide <ChevronDown className="h-4 w-4 text-moss-400" />
              </>
            ) : (
              <>
                Show <ChevronRight className="h-4 w-4 text-moss-400" />
              </>
            )}
          </span>
        </button>

        {kaimahiOpen && (
          <div className="border-t border-emerald-500/20 p-5 pt-4 text-left">
            <div className="flex flex-col gap-3">
              {kaimahiMembers.map((member) => {
                const isSelf = member.id === profile.id
                const isUpdating = updatingRoleId === member.id
                const assignedIds = staffVenueMap[member.id] || []

                return (
                  <div
                    key={member.id}
                    className="rounded-xl border border-emerald-500/20 bg-forest-950/75 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {member.avatarUrl ? (
                          <img
                            src={member.avatarUrl}
                            alt={member.name}
                            className="h-11 w-11 shrink-0 rounded-full border border-moss-400/50 object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-forest-900 text-xs font-bold text-moss-300">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <strong className="text-sm font-bold text-moss-200">
                            {member.name}
                          </strong>{' '}
                          {isSelf && (
                            <span className="text-xs font-semibold text-moss-400">
                              (You)
                            </span>
                          )}
                          <p className="text-xs text-emerald-200/70">
                            {member.email}
                          </p>
                        </div>
                      </div>

                      <select
                        disabled={isSelf || isUpdating}
                        value={member.role}
                        onChange={(e) =>
                          handleRoleChange(member, e.target.value as UserRole)
                        }
                        className={`rounded-xl border border-emerald-500/30 px-3 py-1.5 text-xs font-bold uppercase focus:border-moss-400 focus:outline-none ${
                          isSelf
                            ? 'cursor-not-allowed bg-forest-900/50 text-emerald-400/50'
                            : 'cursor-pointer bg-forest-900 text-moss-200'
                        }`}
                      >
                        <option value="staff">Staff / Kaimahi</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>

                    {/* Inline Venue Assignments for Staff */}
                    {member.role === 'admin' ? (
                      <p className="mt-2.5 text-xs font-medium text-moss-300/85">
                        Full access to all {venues.length} organisation venues
                      </p>
                    ) : (
                      <div className="mt-3 border-t border-emerald-500/15 pt-2.5">
                        <span className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide text-emerald-200/70 uppercase">
                          <MapPin className="h-3 w-3 text-moss-400" />
                          Assigned Sites
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {venues.map((venue) => {
                            const checked = assignedIds.includes(venue.id)
                            return (
                              <label
                                key={venue.id}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                                  checked
                                    ? 'border-moss-400/50 bg-moss-500/15 text-moss-200'
                                    : 'border-emerald-500/20 bg-forest-900/70 text-emerald-200/70 hover:border-emerald-400/40'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    handleToggleStaffVenue(member.id, venue.id)
                                  }
                                  className="accent-moss-500"
                                />
                                {venue.name}
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2B: WHĀNAU / PARENTS (COLLAPSIBLE ACCORDION + SEARCH) */}
      <section className="overflow-hidden rounded-2xl border border-emerald-500/25 bg-forest-800/90 shadow-lg">
        <button
          type="button"
          onClick={() => setWhanauOpen((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 p-5 text-left transition hover:bg-forest-800"
        >
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-moss-400" />
            <div>
              <h3 className="text-base font-bold text-moss-300">
                Whānau / Parents ({parents.length})
              </h3>
              <p className="text-xs text-emerald-200/70">
                Registered parents &amp; caregivers and their linked tamariki
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/25 bg-forest-950/75 px-2.5 py-1 text-xs font-semibold text-moss-200">
            {whanauOpen ? (
              <>
                Hide <ChevronDown className="h-4 w-4 text-moss-400" />
              </>
            ) : (
              <>
                Show <ChevronRight className="h-4 w-4 text-moss-400" />
              </>
            )}
          </span>
        </button>

        {whanauOpen && (
          <div className="border-t border-emerald-500/20 p-5 pt-4 text-left">
            {parents.length > 5 && (
              <div className="relative mb-3.5">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-emerald-300/60" />
                <input
                  type="text"
                  value={whanauSearch}
                  onChange={(e) => setWhanauSearch(e.target.value)}
                  placeholder="Search whānau by parent name, email, or tamaiti..."
                  className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 py-2 pr-3.5 pl-9 text-xs text-moss-200 placeholder-emerald-400/45 focus:border-moss-400 focus:outline-none sm:text-sm"
                />
              </div>
            )}

            {filteredParents.length === 0 ? (
              <p className="text-xs text-emerald-200/70 sm:text-sm">
                {parents.length === 0
                  ? 'No whānau accounts registered yet.'
                  : 'No whānau matched your search.'}
              </p>
            ) : (
              <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {filteredParents.map((parent) => {
                  const linkedKids = children.filter(
                    (c) => c.parentId === parent.id,
                  )
                  return (
                    <div
                      key={parent.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-emerald-500/20 bg-forest-950/75 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        {parent.avatarUrl ? (
                          <img
                            src={parent.avatarUrl}
                            alt={parent.name}
                            className="h-11 w-11 shrink-0 rounded-full border border-moss-400/50 object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-forest-900 text-xs font-bold text-moss-300">
                            {parent.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <strong className="text-sm font-bold text-moss-200">
                            {parent.name}
                          </strong>
                          <p className="text-xs text-emerald-200/70">
                            {parent.email}
                            {parent.phone ? ` • ${parent.phone}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {linkedKids.length === 0 ? (
                          <span className="rounded-lg border border-emerald-500/20 bg-forest-900/70 px-2.5 py-0.5 text-xs text-emerald-200/60">
                            No tamariki linked
                          </span>
                        ) : (
                          linkedKids.map((kid) => (
                            <span
                              key={kid.id}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-moss-400/35 bg-moss-500/15 px-2.5 py-0.5 text-xs font-semibold text-moss-200"
                            >
                              {kid.imageUrl ? (
                                <img
                                  src={kid.imageUrl}
                                  alt={kid.name}
                                  className="h-4 w-4 rounded-full object-cover"
                                />
                              ) : (
                                <Baby className="h-3 w-3 text-moss-300" />
                              )}
                              {kid.name}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 3: ENROL A TAMAITI DIRECTLY */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-left shadow-lg">
        <h3 className="mb-3.5 inline-flex items-center gap-2 text-base font-bold text-moss-300">
          <Baby className="h-4 w-4 text-moss-400" />
          Enrol New Tamaiti (Direct)
        </h3>
        <form onSubmit={handleEnrolChild} className="space-y-3.5">
          {/* Mandatory Child Photo Picker */}
          <div className="flex items-center gap-3.5 rounded-xl border border-emerald-500/25 bg-forest-950/75 p-3">
            {childPhotoPreview ? (
              <img
                src={childPhotoPreview}
                alt="Tamaiti preview"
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
                Required so kaimahi can identify every child on the roll.
              </p>
              <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-moss-400/40 bg-forest-900 px-2.5 py-1 text-xs font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-800">
                <Camera className="h-3.5 w-3.5" />
                {childPhotoPreview ? 'Change Photo' : 'Upload Tamaiti Photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    setChildPhotoFile(file)
                    setChildPhotoPreview(URL.createObjectURL(file))
                    setError(null)
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Child&apos;s Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Maia Tūhoe"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Assigned Venue *
              </label>
              <select
                required
                value={selectedVenueId}
                onChange={(e) => setSelectedVenueId(Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
              >
                <option value="">-- Select Venue --</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Linked Parent / Whānau
              </label>
              <select
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
              >
                <option value="">-- Unlinked (Assign Later) --</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.email})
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
                placeholder="e.g. Asthma inhaler in bag"
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Dietary Requirements
              </label>
              <input
                type="text"
                placeholder="e.g. Dairy-free, Halal, Nut allergy"
                value={dietaryRequirements}
                onChange={(e) => setDietaryRequirements(e.target.value)}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingChild || venues.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            {submittingChild ? 'Enrolling...' : 'Enrol Tamaiti'}
          </button>
        </form>
      </section>

      {/* SECTION 4: ACTIVE ENROLLED TAMARIKI */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-left shadow-lg">
        <h3 className="mb-3.5 text-base font-bold text-moss-300">
          Active Enrolled Tamariki ({activeChildren.length})
        </h3>

        {activeChildren.length === 0 ? (
          <p className="text-xs text-emerald-200/70 sm:text-sm">
            No active tamariki enrolled yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {activeChildren.map((child) => {
              const venue = venues.find((v) => v.id === child.venueId)
              const parent = members.find((m) => m.id === child.parentId)
              const isEditing = editingChildId === child.id

              return (
                <div
                  key={child.id}
                  className="rounded-xl border border-emerald-500/20 bg-forest-950/75 p-4"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        {editPhotoPreview ? (
                          <img
                            src={editPhotoPreview}
                            alt={editName}
                            className="h-14 w-14 shrink-0 rounded-full border-2 border-moss-400 object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-900 text-amber-300">
                            <Camera className="h-6 w-6" />
                          </div>
                        )}
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-moss-400/40 bg-forest-900 px-3 py-1.5 text-xs font-bold text-moss-200 transition hover:border-moss-400">
                          <Camera className="h-3.5 w-3.5 text-moss-400" />
                          {editPhotoPreview
                            ? 'Change Tamaiti Photo'
                            : 'Upload Required Photo *'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              setEditPhotoFile(file)
                              setEditPhotoPreview(URL.createObjectURL(file))
                              setError(null)
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
                      />
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <select
                          value={editVenueId}
                          onChange={(e) =>
                            setEditVenueId(Number(e.target.value))
                          }
                          className="rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
                        >
                          {venues.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editParentId}
                          onChange={(e) => setEditParentId(e.target.value)}
                          className="rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
                        >
                          <option value="">-- Unlinked --</option>
                          {parents.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Medical notes"
                          value={editMedical}
                          onChange={(e) => setEditMedical(e.target.value)}
                          className="rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Dietary requirements"
                          value={editDietary}
                          onChange={(e) => setEditDietary(e.target.value)}
                          className="rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => handleSaveChildEdit(child)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-3.5 py-1.5 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {savingEdit ? 'Saving...' : 'Save Changes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingChildId(null)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-forest-900 px-3.5 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-forest-800"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3.5">
                        {child.imageUrl ? (
                          <img
                            src={child.imageUrl}
                            alt={child.name}
                            className="h-14 w-14 shrink-0 rounded-full border-2 border-moss-400/60 object-cover shadow-sm"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-forest-900 text-moss-300">
                            <Baby className="h-6 w-6" />
                          </div>
                        )}

                        <div className="space-y-1">
                          <strong className="text-base font-bold text-moss-200">
                            {child.name}
                          </strong>
                          <p className="text-xs text-emerald-200/75 sm:text-sm">
                            <span className="font-semibold text-moss-300">
                              Venue:
                            </span>{' '}
                            {venue ? venue.name : 'Unassigned'} •{' '}
                            <span className="font-semibold text-moss-300">
                              Whānau:
                            </span>{' '}
                            {parent
                              ? `${parent.name} (${parent.email})`
                              : 'Not linked yet'}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {child.medicalNotes && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-950/60 px-2.5 py-0.5 text-xs font-semibold text-rose-200">
                                <HeartPulse className="h-3.5 w-3.5 text-rose-300" />
                                Medical: {child.medicalNotes}
                              </span>
                            )}
                            {child.dietaryRequirements && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-950/60 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                                <Utensils className="h-3.5 w-3.5 text-amber-300" />
                                Dietary: {child.dietaryRequirements}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => startEditingChild(child)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl border border-emerald-500/25 bg-forest-900 px-3 py-1.5 text-xs font-bold text-moss-200 transition hover:border-moss-400/50 hover:text-moss-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* SECTION 5: MANAGE VENUES */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-left shadow-lg">
        <h3 className="mb-3.5 inline-flex items-center gap-2 text-base font-bold text-moss-300">
          <Building2 className="h-4 w-4 text-moss-400" />
          Venues ({venues.length})
        </h3>
        <div className="mb-4 grid gap-2">
          {venues.map((v) => (
            <div
              key={v.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-forest-950/75 px-3.5 py-2.5 text-sm"
            >
              <div>
                <strong className="font-bold text-moss-200">{v.name}</strong>
                {v.address && (
                  <span className="text-emerald-200/70"> — {v.address}</span>
                )}
              </div>
              <Link
                to={`/venues/${v.id}`}
                className="text-xs font-bold text-moss-300 hover:text-moss-200"
              >
                Open Roll →
              </Link>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddVenue} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="New venue name (e.g. Porirua East Hub)"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              className="rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Street address (optional)"
              value={venueAddress}
              onChange={(e) => setVenueAddress(e.target.value)}
              className="rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submittingVenue}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            {submittingVenue ? 'Adding...' : 'Add Venue'}
          </button>
        </form>
      </section>
    </div>
  )
}
