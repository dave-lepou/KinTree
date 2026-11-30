import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import { supabase } from '../utils/supabaseClient'
import type { Child, UserProfile, UserRole, Venue } from '../models/database'

interface OutletContextType {
  profile: UserProfile
}

export default function AdminManage() {
  const { profile } = useOutletContext<OutletContextType>()

  const [venues, setVenues] = useState<Venue[]>([])
  const [members, setMembers] = useState<UserProfile[]>([])
  const [staffVenueMap, setStaffVenueMap] = useState<Record<string, number[]>>(
    {},
  )
  const [children, setChildren] = useState<Child[]>([])
  const [inviteCode, setInviteCode] = useState<string>('')
  const [savingCode, setSavingCode] = useState(false)
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // New Child Form State
  const [childName, setChildName] = useState('')
  const [selectedVenueId, setSelectedVenueId] = useState<number | ''>('')
  const [selectedParentId, setSelectedParentId] = useState<string>('')
  const [medicalNotes, setMedicalNotes] = useState('')
  const [dietaryRequirements, setDietaryRequirements] = useState('')
  const [submittingChild, setSubmittingChild] = useState(false)

  // Editing Child State
  const [editingChildId, setEditingChildId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editVenueId, setEditVenueId] = useState<number | ''>('')
  const [editParentId, setEditParentId] = useState<string>('')
  const [editMedical, setEditMedical] = useState('')
  const [editDietary, setEditDietary] = useState('')

  // New Venue Form State
  const [venueName, setVenueName] = useState('')
  const [venueAddress, setVenueAddress] = useState('')
  const [submittingVenue, setSubmittingVenue] = useState(false)

  const fetchAdminData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [orgRes, venuesRes, profilesRes, childrenRes, staffVenuesRes] =
      await Promise.all([
        supabase
          .from('organizations')
          .select('invite_code')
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
      ])

    if (orgRes.data?.invite_code) {
      setInviteCode(orgRes.data.invite_code)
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
        setSelectedVenueId((prev) => (prev === '' ? mappedVenues[0].id : prev))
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

    setLoading(false)
  }, [profile.organizationId])

  useEffect(() => {
    void fetchAdminData()
  }, [fetchAdminData])

  async function handleRoleChange(member: UserProfile, newRole: UserRole) {
    if (member.id === profile.id) return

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

  async function handleUpdateInviteCode(e: React.FormEvent) {
    e.preventDefault()
    if (!inviteCode.trim()) return

    setSavingCode(true)
    setError(null)
    setSuccessMsg(null)

    const formattedCode = inviteCode.trim().toUpperCase()
    const { error: codeError } = await supabase
      .from('organizations')
      .update({ invite_code: formattedCode })
      .eq('id', profile.organizationId)

    if (codeError) {
      setError(`Failed to update invite code: ${codeError.message}`)
    } else {
      setInviteCode(formattedCode)
      setSuccessMsg(`Whānau invite code updated to "${formattedCode}".`)
    }
    setSavingCode(false)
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
      await fetchAdminData()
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
      await fetchAdminData()
    }
  }

  async function handleEnrolChild(e: React.FormEvent) {
    e.preventDefault()
    if (!childName.trim() || !selectedVenueId) return

    setSubmittingChild(true)
    setError(null)
    setSuccessMsg(null)

    const { error: insertError } = await supabase.from('children').insert({
      name: childName.trim(),
      venue_id: Number(selectedVenueId),
      parent_id: selectedParentId || null,
      medical_notes: medicalNotes.trim() || null,
      dietary_requirements: dietaryRequirements.trim() || null,
      status: 'active',
    })

    if (insertError) {
      setError(`Failed to enrol child: ${insertError.message}`)
    } else {
      setSuccessMsg(`${childName.trim()} has been enrolled!`)
      setChildName('')
      setSelectedParentId('')
      setMedicalNotes('')
      setDietaryRequirements('')
      await fetchAdminData()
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
    setSuccessMsg(null)
    setError(null)
  }

  async function handleSaveChildEdit(childId: number) {
    if (!editName.trim() || !editVenueId) return

    setError(null)
    const { error: updateError } = await supabase
      .from('children')
      .update({
        name: editName.trim(),
        venue_id: Number(editVenueId),
        parent_id: editParentId || null,
        medical_notes: editMedical.trim() || null,
        dietary_requirements: editDietary.trim() || null,
      })
      .eq('id', childId)

    if (updateError) {
      setError(`Failed to update child: ${updateError.message}`)
    } else {
      setEditingChildId(null)
      setSuccessMsg('Tamaiti details updated.')
      await fetchAdminData()
    }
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
      await fetchAdminData()
    }

    setSubmittingVenue(false)
  }

  if (profile.role !== 'admin') {
    return (
      <div style={cardStyle}>
        <h2>Access Restricted</h2>
        <p>Only organisation administrators can access this page.</p>
      </div>
    )
  }

  if (loading) {
    return <p>Loading administration tools...</p>
  }

  const parents = members.filter((m) => m.role === 'parent')
  const staffMembers = members.filter((m) => m.role === 'staff')
  const pendingChildren = children.filter((c) => c.status === 'pending')
  const activeChildren = children.filter((c) => c.status !== 'pending')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h2>Admin Management 🛠️</h2>
        <p style={{ color: '#555' }}>
          Approve whānau enrolments, manage kaimahi roles &amp; site
          assignments, and configure venues for{' '}
          <strong>{profile.organizations?.name}</strong>.
        </p>
      </div>

      {error && <div style={errorBoxStyle}>{error}</div>}
      {successMsg && <div style={successBoxStyle}>{successMsg}</div>}

      {/* SECTION 0: PENDING ENROLMENT APPROVALS */}
      {pendingChildren.length > 0 && (
        <section
          style={{
            ...cardStyle,
            border: '2px solid #f59e0b',
            background: '#fffbeb',
          }}
        >
          <h3 style={{ marginTop: 0, color: '#92400e' }}>
            ⏳ Pending Whānau Enrolment Requests ({pendingChildren.length})
          </h3>
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
          >
            {pendingChildren.map((child) => {
              const venue = venues.find((v) => v.id === child.venueId)
              const parent = members.find((m) => m.id === child.parentId)

              return (
                <div
                  key={child.id}
                  style={{
                    ...listItemStyle,
                    background: '#ffffff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '1.05rem' }}>
                      {child.name}
                    </strong>
                    <p style={{ margin: '0.2rem 0', fontSize: '0.88rem' }}>
                      <strong>Requested Venue:</strong>{' '}
                      {venue?.name || 'Unknown'} | <strong>Parent:</strong>{' '}
                      {parent ? `${parent.name} (${parent.email})` : 'Unknown'}
                    </p>
                    {child.medicalNotes && (
                      <p
                        style={{
                          margin: '0.2rem 0',
                          fontSize: '0.85rem',
                          color: '#b91c1c',
                        }}
                      >
                        🩺 Medical: {child.medicalNotes}
                      </p>
                    )}
                    {child.dietaryRequirements && (
                      <p
                        style={{
                          margin: '0.2rem 0',
                          fontSize: '0.85rem',
                          color: '#92400e',
                        }}
                      >
                        🥗 Dietary: {child.dietaryRequirements}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => handleApproveEnrolment(child)}
                      style={primaryButtonStyle}
                    >
                      ✅ Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineEnrolment(child)}
                      style={{
                        ...secondaryButtonStyle,
                        background: '#fee2e2',
                        color: '#991b1b',
                      }}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* SECTION 1: WHĀNAU INVITE CODE */}
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Whānau Registration Invite Code 🔑</h3>
        <p style={{ fontSize: '0.88rem', color: '#555', marginTop: 0 }}>
          Share this code with parents so they can create their own Kintree
          account and request enrolment for their tamariki.
        </p>
        <form
          onSubmit={handleUpdateInviteCode}
          style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}
        >
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="e.g. KINTREE2026"
            style={{ ...inputStyle, maxWidth: '240px', fontWeight: 'bold' }}
          />
          <button
            type="submit"
            disabled={savingCode}
            style={secondaryButtonStyle}
          >
            {savingCode ? 'Saving...' : 'Update Code'}
          </button>
        </form>
      </section>

      {/* SECTION 2: TEAM & WHĀNAU ROLES */}
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>
          Team &amp; Whānau Members ({members.length})
        </h3>
        <p style={{ fontSize: '0.88rem', color: '#555', marginTop: 0 }}>
          Assign <strong>Staff</strong> (kaimahi) or <strong>Admin</strong>{' '}
          roles. Staff have restricted shift access to assigned rolls,
          allergies, and the Staff Zone.
        </p>

        <div
          style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
        >
          {members.map((member) => {
            const isSelf = member.id === profile.id
            const isUpdating = updatingRoleId === member.id

            return (
              <div
                key={member.id}
                style={{
                  ...listItemStyle,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <strong>{member.name}</strong>{' '}
                  {isSelf && (
                    <span style={{ fontSize: '0.8rem', color: '#2c5e43' }}>
                      (You)
                    </span>
                  )}
                  <p
                    style={{
                      margin: '0.15rem 0 0',
                      fontSize: '0.85rem',
                      color: '#555',
                    }}
                  >
                    {member.email}
                  </p>
                </div>

                <select
                  disabled={isSelf || isUpdating}
                  value={member.role}
                  onChange={(e) =>
                    handleRoleChange(member, e.target.value as UserRole)
                  }
                  style={{
                    padding: '0.4rem 0.65rem',
                    borderRadius: '4px',
                    border: '1px solid #9ca3af',
                    fontWeight: 'bold',
                    background: isSelf ? '#e5e7eb' : '#ffffff',
                    cursor: isSelf ? 'not-allowed' : 'pointer',
                  }}
                >
                  <option value="parent">Parent / Whānau</option>
                  <option value="staff">Staff / Kaimahi</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            )
          })}
        </div>
      </section>

      {/* SECTION 2B: STAFF SITE ASSIGNMENTS */}
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Staff Site Assignments 📍</h3>
        <p style={{ fontSize: '0.88rem', color: '#555', marginTop: 0 }}>
          Choose which sites each kaimahi can view and run roll calls for.
          Admins automatically have access to all venues.
        </p>

        {staffMembers.length === 0 ? (
          <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
            No staff members yet. Promote a member to Staff above to assign
            venues.
          </p>
        ) : (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
          >
            {staffMembers.map((staffMember) => {
              const assignedIds = staffVenueMap[staffMember.id] || []
              return (
                <div key={staffMember.id} style={listItemStyle}>
                  <div style={{ marginBottom: '0.5rem' }}>
                    <strong>{staffMember.name}</strong>{' '}
                    <span style={{ fontSize: '0.85rem', color: '#555' }}>
                      ({staffMember.email})
                    </span>
                  </div>
                  <div
                    style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem' }}
                  >
                    {venues.map((venue) => {
                      const checked = assignedIds.includes(venue.id)
                      return (
                        <label
                          key={venue.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              handleToggleStaffVenue(staffMember.id, venue.id)
                            }
                          />
                          {venue.name}
                        </label>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* SECTION 3: ENROL A TAMAITI DIRECTLY */}
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Enrol New Tamaiti (Direct)</h3>
        <form
          onSubmit={handleEnrolChild}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
        >
          <div>
            <label style={labelStyle}>Child&apos;s Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Maia Tūhoe"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={labelStyle}>Assigned Venue *</label>
              <select
                required
                value={selectedVenueId}
                onChange={(e) => setSelectedVenueId(Number(e.target.value))}
                style={inputStyle}
              >
                <option value="">-- Select Venue --</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={labelStyle}>Linked Parent / Whānau</label>
              <select
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
                style={inputStyle}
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

          <div>
            <label style={labelStyle}>Medical Notes</label>
            <input
              type="text"
              placeholder="e.g. Asthma inhaler in bag, mild bee allergy"
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Dietary Requirements</label>
            <input
              type="text"
              placeholder="e.g. Dairy-free, Halal, Nut allergy"
              value={dietaryRequirements}
              onChange={(e) => setDietaryRequirements(e.target.value)}
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            disabled={submittingChild || venues.length === 0}
            style={primaryButtonStyle}
          >
            {submittingChild ? 'Enrolling...' : '+ Enrol Tamaiti'}
          </button>
        </form>
      </section>

      {/* SECTION 4: ACTIVE ENROLLED TAMARIKI */}
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>
          Active Enrolled Tamariki ({activeChildren.length})
        </h3>

        {activeChildren.length === 0 ? (
          <p style={{ color: '#666' }}>No active tamariki enrolled yet.</p>
        ) : (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            {activeChildren.map((child) => {
              const venue = venues.find((v) => v.id === child.venueId)
              const parent = members.find((m) => m.id === child.parentId)
              const isEditing = editingChildId === child.id

              return (
                <div key={child.id} style={listItemStyle}>
                  {isEditing ? (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.6rem',
                      }}
                    >
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        style={inputStyle}
                      />
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <select
                          value={editVenueId}
                          onChange={(e) =>
                            setEditVenueId(Number(e.target.value))
                          }
                          style={inputStyle}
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
                          style={inputStyle}
                        >
                          <option value="">-- Unlinked --</option>
                          {parents.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        placeholder="Medical notes"
                        value={editMedical}
                        onChange={(e) => setEditMedical(e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="text"
                        placeholder="Dietary requirements"
                        value={editDietary}
                        onChange={(e) => setEditDietary(e.target.value)}
                        style={inputStyle}
                      />
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => handleSaveChildEdit(child.id)}
                          style={primaryButtonStyle}
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingChildId(null)}
                          style={secondaryButtonStyle}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '1rem',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '1.05rem' }}>
                          {child.name}
                        </strong>
                        <p
                          style={{
                            margin: '0.25rem 0',
                            fontSize: '0.88rem',
                            color: '#444',
                          }}
                        >
                          <strong>Venue:</strong>{' '}
                          {venue ? venue.name : 'Unassigned'} |{' '}
                          <strong>Whānau:</strong>{' '}
                          {parent
                            ? `${parent.name} (${parent.email})`
                            : '⚠️ Not linked yet'}
                        </p>
                        {child.medicalNotes && (
                          <p
                            style={{
                              margin: '0.2rem 0',
                              fontSize: '0.85rem',
                              color: '#b91c1c',
                            }}
                          >
                            🩺 Medical: {child.medicalNotes}
                          </p>
                        )}
                        {child.dietaryRequirements && (
                          <p
                            style={{
                              margin: '0.2rem 0',
                              fontSize: '0.85rem',
                              color: '#92400e',
                            }}
                          >
                            🥗 Dietary: {child.dietaryRequirements}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => startEditingChild(child)}
                        style={secondaryButtonStyle}
                      >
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
      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Venues ({venues.length})</h3>
        <ul style={{ paddingLeft: '1.2rem', marginBottom: '1.25rem' }}>
          {venues.map((v) => (
            <li key={v.id} style={{ marginBottom: '0.35rem' }}>
              <strong>{v.name}</strong>
              {v.address ? ` — ${v.address}` : ''}
            </li>
          ))}
        </ul>

        <form
          onSubmit={handleAddVenue}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
        >
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              required
              placeholder="New venue name (e.g. Porirua East Hub)"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              style={{ ...inputStyle, flex: 1, minWidth: '200px' }}
            />
            <input
              type="text"
              placeholder="Street address (optional)"
              value={venueAddress}
              onChange={(e) => setVenueAddress(e.target.value)}
              style={{ ...inputStyle, flex: 1, minWidth: '200px' }}
            />
          </div>
          <button
            type="submit"
            disabled={submittingVenue}
            style={primaryButtonStyle}
          >
            {submittingVenue ? 'Adding...' : '+ Add Venue'}
          </button>
        </form>
      </section>
    </div>
  )
}

const cardStyle: React.CSSProperties = {
  border: '1px solid #ddd',
  borderRadius: '8px',
  padding: '1.25rem',
  background: '#fff',
}

const listItemStyle: React.CSSProperties = {
  border: '1px solid #e5e7eb',
  borderRadius: '6px',
  padding: '0.85rem',
  background: '#f9fafb',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 'bold',
  marginBottom: '0.25rem',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.5rem',
  borderRadius: '4px',
  border: '1px solid #ccc',
  fontSize: '0.95rem',
  boxSizing: 'border-box',
}

const primaryButtonStyle: React.CSSProperties = {
  padding: '0.55rem 1rem',
  background: '#2c5e43',
  color: 'white',
  border: 'none',
  borderRadius: '4px',
  fontWeight: 'bold',
  cursor: 'pointer',
  alignSelf: 'flex-start',
}

const secondaryButtonStyle: React.CSSProperties = {
  padding: '0.4rem 0.75rem',
  background: '#e5e7eb',
  color: '#111',
  border: 'none',
  borderRadius: '4px',
  fontWeight: 'bold',
  cursor: 'pointer',
}

const errorBoxStyle: React.CSSProperties = {
  padding: '0.75rem 1rem',
  background: '#fee2e2',
  color: '#991b1b',
  borderRadius: '6px',
  fontWeight: 'bold',
}

const successBoxStyle: React.CSSProperties = {
  padding: '0.75rem 1rem',
  background: '#dcfce7',
  color: '#166534',
  borderRadius: '6px',
  fontWeight: 'bold',
}
