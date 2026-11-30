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

  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD
  const [selectedDate, setSelectedDate] = useState<string>(today)

  const [venue, setVenue] = useState<Venue | null>(null)
  const [children, setChildren] = useState<Child[]>([])
  const [attendanceMap, setAttendanceMap] = useState<
    Record<number, AttendanceRecord>
  >({})
  const [loading, setLoading] = useState<boolean>(true)
  const [savingChildId, setSavingChildId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const displayDate = selectedDate.split('-').reverse().join('-')
  const isToday = selectedDate === today

  const shiftDate = (days: number) => {
    const [year, month, day] = selectedDate.split('-').map(Number)
    const dateObj = new Date(year, month - 1, day + days)
    setSelectedDate(dateObj.toLocaleDateString('en-CA'))
  }

  // 1. Load Venue & Active Children when venueId changes
  useEffect(() => {
    async function loadVenueAndChildren() {
      if (!venueId || profile.role === 'parent') return
      setLoading(true)
      setError(null)

      const numericVenueId = Number(venueId)

      const [venueRes, childrenRes] = await Promise.all([
        supabase
          .from('venues')
          .select('id, organization_id, name, address')
          .eq('id', numericVenueId)
          .single(),
        supabase
          .from('children')
          .select(
            'id, parent_id, venue_id, name, image_url, medical_notes, dietary_requirements, status',
          )
          .eq('venue_id', numericVenueId)
          .eq('status', 'active')
          .order('name'),
      ])

      if (venueRes.error) {
        setError(venueRes.error.message)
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

      if (childrenRes.error) {
        setError(childrenRes.error.message)
        setLoading(false)
        return
      }

      const mappedChildren: Child[] = (childrenRes.data || []).map((c) => ({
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
      setLoading(false)
    }

    loadVenueAndChildren()
  }, [venueId, profile.role])

  // 2. Load Attendance Records whenever children or selectedDate changes
  useEffect(() => {
    async function loadAttendanceForDate() {
      if (children.length === 0) {
        setAttendanceMap({})
        return
      }

      const childIds = children.map((c) => c.id)
      const { data: attData, error: attError } = await supabase
        .from('attendance')
        .select('id, child_id, date, status, checked_in_by')
        .in('child_id', childIds)
        .eq('date', selectedDate)

      if (attError) {
        setError(attError.message)
      } else {
        const map: Record<number, AttendanceRecord> = {}
        ;(attData || []).forEach((a) => {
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

    loadAttendanceForDate()
  }, [children, selectedDate])

  const handleStatusChange = async (
    childId: number,
    newStatus: AttendanceStatus,
  ) => {
    setSavingChildId(childId)
    const existingRecord = attendanceMap[childId]

    if (existingRecord) {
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
      const { data, error } = await supabase
        .from('attendance')
        .insert({
          child_id: childId,
          date: selectedDate,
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

  const presentCount = children.filter(
    (c) => attendanceMap[c.id]?.status === 'present',
  ).length
  const absentCount = children.filter(
    (c) => attendanceMap[c.id]?.status === 'absent',
  ).length
  const pickedUpCount = children.filter(
    (c) => attendanceMap[c.id]?.status === 'picked-up',
  ).length
  const unmarkedCount =
    children.length - (presentCount + absentCount + pickedUpCount)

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
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <h2>{venue.name} — Roll Call</h2>
            <p
              style={{
                color: '#4b5563',
                fontSize: '0.9rem',
                marginTop: '0.25rem',
              }}
            >
              {venue.address || 'No address listed'} &nbsp;|&nbsp;{' '}
              <strong>Viewing Date:</strong> {displayDate}{' '}
              {isToday && (
                <span
                  style={{
                    marginLeft: '0.35rem',
                    padding: '0.1rem 0.45rem',
                    background: '#2c5e43',
                    color: 'white',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                  }}
                >
                  Today
                </span>
              )}
            </p>
          </div>

          {/* Date Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              style={dateNavButtonStyle}
              title="Previous day"
            >
              ← Prev
            </button>
            <input
              type="date"
              value={selectedDate}
              max={today}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value)
              }}
              style={{
                padding: '0.4rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid #9ca3af',
                fontSize: '0.88rem',
              }}
            />
            <button
              type="button"
              onClick={() => shiftDate(1)}
              disabled={isToday}
              style={{
                ...dateNavButtonStyle,
                opacity: isToday ? 0.5 : 1,
                cursor: isToday ? 'not-allowed' : 'pointer',
              }}
              title="Next day"
            >
              Next →
            </button>
            {!isToday && (
              <button
                type="button"
                onClick={() => setSelectedDate(today)}
                style={{
                  ...dateNavButtonStyle,
                  background: '#2c5e43',
                  color: 'white',
                  border: 'none',
                }}
              >
                Today
              </button>
            )}
          </div>
        </div>

        {/* Summary Strip */}
        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginTop: '1rem',
            paddingTop: '0.85rem',
            borderTop: '1px solid #a7f3d0',
            fontSize: '0.85rem',
          }}
        >
          <span style={summaryPillStyle('#dcfce7', '#166534')}>
            ✅ Present: <strong>{presentCount}</strong>
          </span>
          <span style={summaryPillStyle('#dbeafe', '#1e40af')}>
            🚗 Picked Up: <strong>{pickedUpCount}</strong>
          </span>
          <span style={summaryPillStyle('#fee2e2', '#991b1b')}>
            ❌ Absent: <strong>{absentCount}</strong>
          </span>
          <span style={summaryPillStyle('#f3f4f6', '#374151')}>
            ⏳ Unmarked: <strong>{unmarkedCount}</strong>
          </span>
        </div>
      </section>

      {children.length === 0 ? (
        <p>No active tamariki enrolled at this venue yet.</p>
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

const dateNavButtonStyle: React.CSSProperties = {
  padding: '0.4rem 0.65rem',
  background: '#ffffff',
  color: '#1f2937',
  border: '1px solid #9ca3af',
  borderRadius: '6px',
  fontSize: '0.85rem',
  fontWeight: 'bold',
  cursor: 'pointer',
}

function summaryPillStyle(bg: string, color: string): React.CSSProperties {
  return {
    padding: '0.25rem 0.65rem',
    background: bg,
    color,
    borderRadius: '999px',
  }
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
