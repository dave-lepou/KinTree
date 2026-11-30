import { useEffect, useState } from 'react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { AttendanceStatus, Child, Venue } from '../models/database'

export default function ParentDashboard() {
  const { profile } = useUserProfile()
  const [children, setChildren] = useState<Child[]>([])
  const [venues, setVenues] = useState<Venue[]>([])
  const [todayAttendance, setTodayAttendance] = useState<
    Record<number, AttendanceStatus>
  >({})
  const [loading, setLoading] = useState(true)
  const [showEnrolForm, setShowEnrolForm] = useState(false)

  // Enrolment Request Form State
  const [childName, setChildName] = useState('')
  const [venueId, setVenueId] = useState<number | ''>('')
  const [medicalNotes, setMedicalNotes] = useState('')
  const [dietaryRequirements, setDietaryRequirements] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD
  const displayDate = today.split('-').reverse().join('-')

  useEffect(() => {
    loadParentData()
  }, [profile.id, profile.organizationId])

  async function loadParentData() {
    setLoading(true)
    const [childrenRes, venuesRes] = await Promise.all([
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

    let mappedChildren: Child[] = []
    if (childrenRes.data) {
      mappedChildren = childrenRes.data.map((c) => ({
        id: c.id,
        parentId: c.parent_id,
        venueId: c.venue_id,
        name: c.name,
        imageUrl: c.image_url,
        medicalNotes: c.medical_notes,
        dietaryRequirements: c.dietary_requirements,
        status: c.status,
      }))
      setChildren(mappedChildren)
    }

    if (venuesRes.data) {
      const mappedVenues = venuesRes.data.map((v) => ({
        id: v.id,
        organizationId: v.organization_id,
        name: v.name,
        address: v.address,
      }))
      setVenues(mappedVenues)
      if (mappedVenues.length > 0 && venueId === '') {
        setVenueId(mappedVenues[0].id)
      }
    }

    // Fetch today's attendance for active children
    const activeIds = mappedChildren
      .filter((c) => c.status !== 'pending')
      .map((c) => c.id)

    if (activeIds.length > 0) {
      const { data: attData } = await supabase
        .from('attendance')
        .select('child_id, status')
        .in('child_id', activeIds)
        .eq('date', today)

      if (attData) {
        const statusMap: Record<number, AttendanceStatus> = {}
        attData.forEach((row) => {
          statusMap[row.child_id] = row.status as AttendanceStatus
        })
        setTodayAttendance(statusMap)
      }
    }

    setLoading(false)
  }

  async function handleRequestEnrolment(e: React.FormEvent) {
    e.preventDefault()
    if (!childName.trim() || !venueId) return

    setSubmitting(true)
    setError(null)
    setFeedback(null)

    const { error: insertError } = await supabase.from('children').insert({
      name: childName.trim(),
      venue_id: Number(venueId),
      parent_id: profile.id,
      medical_notes: medicalNotes.trim() || null,
      dietary_requirements: dietaryRequirements.trim() || null,
      status: 'pending',
    })

    if (insertError) {
      setError(`Could not submit enrolment: ${insertError.message}`)
    } else {
      setFeedback(
        `Ngā mihi! Enrolment request for ${childName.trim()} has been sent to the centre coordinator for approval.`,
      )
      setChildName('')
      setMedicalNotes('')
      setDietaryRequirements('')
      setShowEnrolForm(false)
      await loadParentData()
    }

    setSubmitting(false)
  }

  function renderAttendanceBadge(status?: AttendanceStatus) {
    if (status === 'present') {
      return (
        <span style={pillStyle('#dcfce7', '#166534')}>
          ✅ Checked In (Present)
        </span>
      )
    }
    if (status === 'picked-up') {
      return <span style={pillStyle('#dbeafe', '#1e40af')}>🚗 Picked Up</span>
    }
    if (status === 'absent') {
      return (
        <span style={pillStyle('#fee2e2', '#991b1b')}>❌ Marked Absent</span>
      )
    }
    return (
      <span style={pillStyle('#f3f4f6', '#4b5563')}>🕒 Not Checked In Yet</span>
    )
  }

  if (loading) return <p>Loading your whānau dashboard...</p>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div>
          <h3 style={{ margin: 0 }}>Your Tamariki ({children.length})</h3>
          <p
            style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#555' }}
          >
            Today&apos;s Roll Status ({displayDate})
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowEnrolForm(!showEnrolForm)
            setError(null)
            setFeedback(null)
          }}
          style={{
            padding: '0.5rem 0.9rem',
            background: '#2c5e43',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          {showEnrolForm ? 'Cancel' : '+ Enrol a Tamaiti'}
        </button>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.75rem 1rem',
            background: '#dcfce7',
            color: '#166534',
            borderRadius: '6px',
            fontWeight: 'bold',
          }}
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '0.75rem 1rem',
            background: '#fee2e2',
            color: '#991b1b',
            borderRadius: '6px',
            fontWeight: 'bold',
          }}
        >
          {error}
        </div>
      )}

      {showEnrolForm && (
        <form
          onSubmit={handleRequestEnrolment}
          style={{
            padding: '1.25rem',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            background: '#f9fafb',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          <h4 style={{ margin: 0 }}>New Tamaiti Enrolment Request</h4>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#4b5563' }}>
            Your centre coordinator will review and approve this enrolment
            before your child appears on the daily roll.
          </p>

          <div>
            <label style={labelStyle}>Child&apos;s Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Tama Williams"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Preferred Venue *</label>
            <select
              required
              value={venueId}
              onChange={(e) => setVenueId(Number(e.target.value))}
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

          <div>
            <label style={labelStyle}>Medical Notes (optional)</label>
            <input
              type="text"
              placeholder="e.g. Asthma inhaler, allergies"
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Dietary Requirements (optional)</label>
            <input
              type="text"
              placeholder="e.g. Vegetarian, nut-free"
              value={dietaryRequirements}
              onChange={(e) => setDietaryRequirements(e.target.value)}
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: '0.6rem 1rem',
              background: '#2c5e43',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 'bold',
              cursor: 'pointer',
              alignSelf: 'flex-start',
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Enrolment Request'}
          </button>
        </form>
      )}

      {children.length === 0 ? (
        <p style={{ color: '#4b5563' }}>
          No tamariki linked to your account yet. Click{' '}
          <strong>+ Enrol a Tamaiti</strong> above to request enrolment!
        </p>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {children.map((child) => {
            const venue = venues.find((v) => v.id === child.venueId)
            const isPending = child.status === 'pending'
            const status = todayAttendance[child.id]

            return (
              <div
                key={child.id}
                style={{
                  padding: '1rem 1.25rem',
                  border: isPending ? '1px solid #f59e0b' : '1px solid #e5e7eb',
                  borderRadius: '8px',
                  background: isPending ? '#fffbeb' : '#ffffff',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  <h4 style={{ margin: 0 }}>{child.name}</h4>
                  {isPending ? (
                    <span style={pillStyle('#fef3c7', '#92400e')}>
                      ⏳ Pending Admin Approval
                    </span>
                  ) : (
                    renderAttendanceBadge(status)
                  )}
                </div>
                <p
                  style={{
                    margin: '0.35rem 0 0',
                    fontSize: '0.9rem',
                    color: '#4b5563',
                  }}
                >
                  <strong>Venue:</strong> {venue?.name || 'Assigned Venue'}
                </p>
                {child.medicalNotes && (
                  <p
                    style={{
                      margin: '0.25rem 0 0',
                      fontSize: '0.85rem',
                      color: '#b91c1c',
                    }}
                  >
                    <strong>Medical:</strong> {child.medicalNotes}
                  </p>
                )}
                {child.dietaryRequirements && (
                  <p
                    style={{
                      margin: '0.25rem 0 0',
                      fontSize: '0.85rem',
                      color: '#92400e',
                    }}
                  >
                    <strong>Dietary:</strong> {child.dietaryRequirements}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function pillStyle(bg: string, color: string): React.CSSProperties {
  return {
    padding: '0.22rem 0.6rem',
    borderRadius: '999px',
    fontSize: '0.78rem',
    fontWeight: 'bold',
    background: bg,
    color,
  }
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
  boxSizing: 'border-box',
}
