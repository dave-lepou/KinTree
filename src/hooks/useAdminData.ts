import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabaseClient'
import type {
  AuthorisedPickup,
  Child,
  UserProfile,
  UserRole,
  Venue,
} from '../models/database'

export function useAdminData(organizationId: number, enabled: boolean) {
  const [venues, setVenues] = useState<Venue[]>([])
  const [members, setMembers] = useState<UserProfile[]>([])
  const [staffVenueMap, setStaffVenueMap] = useState<Record<string, number[]>>(
    {},
  )
  const [children, setChildren] = useState<Child[]>([])
  const [pickups, setPickups] = useState<AuthorisedPickup[]>([])

  const [inviteCode, setInviteCode] = useState('')
  const [staffInviteCode, setStaffInviteCode] = useState('')
  const [savingCodes, setSavingCodes] = useState(false)
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null)

  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const triggerReload = () => setRefreshKey((k) => k + 1)

  useEffect(() => {
    if (!enabled) return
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
          .eq('id', organizationId)
          .single(),
        supabase
          .from('venues')
          .select('*')
          .eq('organization_id', organizationId)
          .order('name'),
        supabase
          .from('profiles')
          .select('*')
          .eq('organization_id', organizationId)
          .order('name'),
        supabase.from('children').select('*').order('name'),
        supabase.from('staff_venues').select('profile_id, venue_id'),
        supabase
          .from('authorised_pickups')
          .select('*')
          .eq('organization_id', organizationId)
          .order('created_at', { ascending: false }),
      ])

      if (cancelled) return

      if (orgRes.data?.invite_code) setInviteCode(orgRes.data.invite_code)
      if (orgRes.data?.staff_invite_code) {
        setStaffInviteCode(orgRes.data.staff_invite_code)
      }

      if (venuesRes.error) {
        setError(`Venues error: ${venuesRes.error.message}`)
      } else if (venuesRes.data) {
        setVenues(
          venuesRes.data.map((v) => ({
            id: v.id,
            organizationId: v.organization_id,
            name: v.name,
            address: v.address,
          })),
        )
      }

      if (profilesRes.error) {
        setError(`Members error: ${profilesRes.error.message}`)
      } else if (profilesRes.data) {
        setMembers(
          profilesRes.data.map((p) => ({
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
          })),
        )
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
        setChildren(
          childrenRes.data.map((c) => ({
            id: c.id,
            parentId: c.parent_id,
            venueId: c.venue_id,
            name: c.name,
            imageUrl: c.image_url,
            medicalNotes: c.medical_notes,
            dietaryRequirements: c.dietary_requirements,
            status: c.status || 'active',
          })),
        )
      }

      if (!pickupsRes.error && pickupsRes.data) {
        setPickups(
          pickupsRes.data.map((p) => ({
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
          })),
        )
      }

      setLoading(false)
    }

    void loadAdminData()
    return () => {
      cancelled = true
    }
  }, [enabled, organizationId, refreshKey])

  async function saveInviteCodes(
    nextWhanau: string,
    nextStaff: string,
    currentUserId: string,
  ) {
    const formattedWhanau = nextWhanau.trim().toUpperCase()
    const formattedStaff = nextStaff.trim().toUpperCase()
    if (!formattedWhanau || !formattedStaff) return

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
      .eq('id', organizationId)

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
    void currentUserId
  }

  async function updateMemberRole(
    member: UserProfile,
    newRole: UserRole,
    currentUserId: string,
  ) {
    if (member.id === currentUserId) return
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

  async function toggleStaffVenue(memberId: string, venueId: number) {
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

  async function approveEnrolment(child: Child) {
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

  async function declineEnrolment(child: Child) {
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

  async function approvePickup(pickup: AuthorisedPickup) {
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

  async function declinePickup(pickup: AuthorisedPickup) {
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

  async function uploadChildPhoto(file: File, labelSlug: string) {
    const ext = file.name.split('.').pop() || 'jpg'
    const cleanSlug = labelSlug.toLowerCase().replace(/[^a-z0-9]/g, '_')
    const filePath = `children/${cleanSlug}-${Date.now()}.${ext}`

    const { error: uploadErr } = await supabase.storage
      .from('profile-photos')
      .upload(filePath, file, { upsert: true })

    if (uploadErr) {
      setError(`Child photo upload failed: ${uploadErr.message}`)
      return null
    }

    const { data: publicData } = supabase.storage
      .from('profile-photos')
      .getPublicUrl(filePath)

    return publicData.publicUrl
  }

  async function createChild(payload: {
    name: string
    venueId: number
    parentId: string | null
    medicalNotes: string | null
    dietaryRequirements: string | null
    photoFile: File
  }) {
    setError(null)
    setSuccessMsg(null)

    const uploadedUrl = await uploadChildPhoto(payload.photoFile, payload.name)
    if (!uploadedUrl) return false

    const { error: insertError } = await supabase.from('children').insert({
      name: payload.name,
      venue_id: payload.venueId,
      parent_id: payload.parentId,
      image_url: uploadedUrl,
      medical_notes: payload.medicalNotes,
      dietary_requirements: payload.dietaryRequirements,
      status: 'active',
    })

    if (insertError) {
      setError(`Failed to enrol child: ${insertError.message}`)
      return false
    }

    setSuccessMsg(`${payload.name} has been enrolled with photo!`)
    triggerReload()
    return true
  }

  async function updateChild(
    child: Child,
    payload: {
      name: string
      venueId: number
      parentId: string | null
      medicalNotes: string | null
      dietaryRequirements: string | null
      photoFile: File | null
    },
  ) {
    setError(null)
    setSuccessMsg(null)

    let finalImageUrl = child.imageUrl
    if (payload.photoFile) {
      const uploadedUrl = await uploadChildPhoto(
        payload.photoFile,
        payload.name,
      )
      if (!uploadedUrl) return false
      finalImageUrl = uploadedUrl
    }

    const { error: updateError } = await supabase
      .from('children')
      .update({
        name: payload.name,
        venue_id: payload.venueId,
        parent_id: payload.parentId,
        image_url: finalImageUrl,
        medical_notes: payload.medicalNotes,
        dietary_requirements: payload.dietaryRequirements,
      })
      .eq('id', child.id)

    if (updateError) {
      setError(`Failed to update child: ${updateError.message}`)
      return false
    }

    setSuccessMsg('Tamaiti details & photo updated.')
    triggerReload()
    return true
  }

  async function createVenue(name: string, address: string | null) {
    setError(null)
    setSuccessMsg(null)

    const { error: venueError } = await supabase.from('venues').insert({
      organization_id: organizationId,
      name,
      address,
    })

    if (venueError) {
      setError(`Failed to add venue: ${venueError.message}`)
      return false
    }

    setSuccessMsg(`Venue "${name}" added!`)
    triggerReload()
    return true
  }

  return {
    venues,
    members,
    staffVenueMap,
    children,
    pickups,
    inviteCode,
    staffInviteCode,
    savingCodes,
    updatingRoleId,
    loading,
    error,
    setError,
    successMsg,
    saveInviteCodes,
    updateMemberRole,
    toggleStaffVenue,
    approveEnrolment,
    declineEnrolment,
    approvePickup,
    declinePickup,
    createChild,
    updateChild,
    createVenue,
  }
}
