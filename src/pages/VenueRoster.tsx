// src/pages/VenueRoster.tsx
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type {
  AttendanceRecord,
  AttendanceStatus,
  Child,
  Venue,
} from '../models/database'

export default function VenueRoster() {
  const { venueId } = useParams()
  const { profile } = useUserProfile()

  const [venue, setVenue] = useState<Venue | null>(null)
  const [children, setChildren] = useState<Child[]>([])
  const [attendanceMap, setAttendanceMap] = useState<
    Record<number, AttendanceRecord>
  >({})
  const [loading, setLoading] = useState<boolean>(true)
  const [savingChildId, setSavingChildId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Local YYYY-MM-DD string for database queries
  const today = new Date().toLocaleDateString('en-CA')
  // Display format DD-MM-YYYY for NZ UI
  const displayDate = today.split('-').reverse().join('-')

  useEffect(() => {
    async function loadRosterData() {
      if (!venueId || profile.role === 'parent') return
      setLoading(true)
      setError(null)

      const numericVenueId = Number(venueId)

      // 1. Fetch venue info
      const { data: venueData, error: venueError } = await supabase
        .from('venues')
        .select('id, organization_id, name, address')
        .eq('id', numericVenueId)
        .single()

      if (venueError) {
        setError(venueError.message)
        setLoading(false)
        return
      }

      setVenue({
        id: venueData.id,
        organizationId: venueData.organization_id,
        name: venueData.name,
        address: venueData.address,
      })

      // 2. Fetch children enrolled at this venue
      const { data: childrenData, error: childrenError } = await supabase
        .from('children')
        .select(
          'id, parent_id, venue_id, name, image_url, medical_notes, dietary_requirements',
        )
        .eq('venue_id', numericVenueId)
        .order('name')

      if (childrenError) {
        setError(childrenError.message)
        setLoading(false)
        return
      }

      const mappedChildren: Child[] = (childrenData || []).map((c) => ({
        id: c.id,
        parentId: c.parent_id,
        venueId: c.venue_id,
        name: c.name,
        imageUrl: c.image_url,
        medicalNotes: c.medical_notes,
        dietaryRequirements: c.dietary_requirements,
      }))
      setChildren(mappedChildren)

      // 3. Fetch today's attendance for those children
      if (mappedChildren.length > 0) {
        const childIds = mappedChildren.map((c) => c.id)
        const { data: attData, error: attError } = await supabase
          .from('attendance')
          .select('id, child_id, date, status, checked_in_by')
          .in('child_id', childIds)
          .eq('date', today)

        if (attError) {
          setError(attError.message)
        } else if (attData) {
          const map: Record<number, AttendanceRecord> = {}
          attData.forEach((a) => {
            map[a.child_id] = {
              id: a.id,
              childId: a.child_id,
              date: a.date,
              status: a.status as AttendanceStatus,
              checkedInBy: a.checked_in_by,
            }
          })
          setAttendanceMap(map)
        }
      }

      setLoading(false)
    }

    loadRosterData()
  }, [venueId, today])

  const handleStatusChange = async (
    childId: number,
    newStatus: AttendanceStatus,
  ) => {
    setSavingChildId(childId)
    const existingRecord = attendanceMap[childId]

    if (existingRecord) {
      // Update today's existing attendance row
      const { data, error } = await supabase
        .from('attendance')
        .update({
          status: newStatus,
          checked_in_by: profile.id,
        })
        .eq('id', existingRecord.id)
        .select()
        .single()

      if (!error && data) {
        setAttendanceMap((prev) => ({
          ...prev,
          [childId]: {
            id: data.id,
            childId: data.child_id,
            date: data.date,
            status: data.status as AttendanceStatus,
            checkedInBy: data.checked_in_by,
          },
        }))
      }
    } else {
      // Insert a new attendance row for today
      const { data, error } = await supabase
        .from('attendance')
        .insert({
          child_id: childId,
          date: today,
          status: newStatus,
          checked_in_by: profile.id,
        })
        .select()
        .single()

      if (!error && data) {
        setAttendanceMap((prev) => ({
          ...prev,
          [childId]: {
            id: data.id,
            childId: data.child_id,
            date: data.date,
            status: data.status as AttendanceStatus,
            checkedInBy: data.checked_in_by,
          },
        }))
      }
    }

    setSavingChildId(null)
  }

  if (profile.role === 'parent') {
    return (
      <div>
        <p style={{ marginBottom: '1rem' }}>
          You do not have permission to view the full venue roll call.
        </p>
        <Link to="/" style={{ color: '#2c5e43', fontWeight: 'bold' }}>
          ← Back to Whānau Dashboard
        </Link>
      </div>
    )
  }

  if (loading) return <p>Loading venue roster...</p>
  if (error) return <p style={{ color: '#dc2626' }}>Error: {error}</p>
  if (!venue) return <p>Venue not found.</p>

  const canMarkAttendance = profile.role === 'admin' || profile.role === 'staff'

  return (
    <div>
      <div style={{ marginBottom: '1.25rem' }}>
        <Link
          to="/"
          style={{
            color: '#2c5e43',
            textDecoration: 'none',
            fontWeight: 'bold',
          }}
        >
          ← Back to Dashboard
        </Link>
      </div>

      <section style={headerCardStyle}>
        <h2>{venue.name} — Daily Roll Call</h2>
        <p
          style={{ color: '#4b5563', fontSize: '0.9rem', marginTop: '0.25rem' }}
        >
          {venue.address || 'No address listed'} &nbsp;|&nbsp;{' '}
          <strong>Date:</strong> {displayDate}
        </p>
      </section>

      {children.length === 0 ? (
        <p>No children enrolled at this venue yet.</p>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {children.map((child) => {
            const currentStatus = attendanceMap[child.id]?.status
            const isSaving = savingChildId === child.id

            return (
              <div key={child.id} style={childCardStyle}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <h3 style={{ marginBottom: '0.35rem' }}>{child.name}</h3>
                    {child.medicalNotes && (
                      <p style={alertTextStyle}>
                        <strong>Medical:</strong> {child.medicalNotes}
                      </p>
                    )}
                    {child.dietaryRequirements &&
                      child.dietaryRequirements !== 'None' && (
                        <p style={dietaryTextStyle}>
                          <strong>Dietary:</strong> {child.dietaryRequirements}
                        </p>
                      )}
                  </div>

                  {canMarkAttendance && (
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {(
                        ['present', 'absent', 'picked-up'] as AttendanceStatus[]
                      ).map((statusOption) => {
                        const isActive = currentStatus === statusOption
                        return (
                          <button
                            key={statusOption}
                            disabled={isSaving}
                            onClick={() =>
                              handleStatusChange(child.id, statusOption)
                            }
                            style={getStatusButtonStyle(statusOption, isActive)}
                          >
                            {statusOption === 'present'
                              ? 'Present'
                              : statusOption === 'absent'
                                ? 'Absent'
                                : 'Picked Up'}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

const headerCardStyle: React.CSSProperties = {
  padding: '1.25rem',
  background: '#ecfdf5',
  border: '1px solid #a7f3d0',
  borderRadius: '8px',
  marginBottom: '1.5rem',
}

const childCardStyle: React.CSSProperties = {
  padding: '1rem 1.25rem',
  background: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
}

const alertTextStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  color: '#b91c1c',
  background: '#fef2f2',
  padding: '0.2rem 0.5rem',
  borderRadius: '4px',
  marginTop: '0.25rem',
}

const dietaryTextStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  color: '#92400e',
  background: '#fffbeb',
  padding: '0.2rem 0.5rem',
  borderRadius: '4px',
  marginTop: '0.25rem',
}

function getStatusButtonStyle(
  status: AttendanceStatus,
  isActive: boolean,
): React.CSSProperties {
  const activeColors: Record<AttendanceStatus, string> = {
    present: '#16a34a',
    absent: '#dc2626',
    'picked-up': '#2563eb',
  }

  return {
    padding: '0.45rem 0.75rem',
    borderRadius: '6px',
    border: isActive ? 'none' : '1px solid #d1d5db',
    background: isActive ? activeColors[status] : '#f9fafb',
    color: isActive ? '#ffffff' : '#374151',
    fontWeight: 'bold',
    fontSize: '0.8rem',
    cursor: 'pointer',
  }
}
