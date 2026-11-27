import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabaseClient'
import type { AttendanceStatus } from '../models/database'

interface ParentChildCard {
  id: number
  name: string
  venueName: string
  medicalNotes: string | null
  dietaryRequirements: string | null
  todayStatus: AttendanceStatus | null
}

export default function ParentDashboard() {
  const [children, setChildren] = useState<ParentChildCard[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const today = new Date().toLocaleDateString('en-CA')
  const displayDate = today.split('-').reverse().join('-')

  useEffect(() => {
    async function loadWhanauData() {
      setLoading(true)
      setError(null)

      // 1. Fetch parent's children + joined venue name (RLS automatically filters to parent_id = auth.uid())
      const { data: childrenData, error: childrenError } = await supabase
        .from('children')
        .select('id, name, medical_notes, dietary_requirements, venues(name)')
        .order('name')

      if (childrenError) {
        setError(childrenError.message)
        setLoading(false)
        return
      }

      if (!childrenData || childrenData.length === 0) {
        setChildren([])
        setLoading(false)
        return
      }

      // 2. Fetch today's attendance records for those children
      const childIds = childrenData.map((c) => c.id)
      const { data: attData, error: attError } = await supabase
        .from('attendance')
        .select('child_id, status')
        .in('child_id', childIds)
        .eq('date', today)

      if (attError) {
        setError(attError.message)
        setLoading(false)
        return
      }

      const statusByChildId: Record<number, AttendanceStatus> = {}
      ;(attData || []).forEach((a) => {
        statusByChildId[a.child_id] = a.status as AttendanceStatus
      })

      const mapped: ParentChildCard[] = childrenData.map((c) => {
        // Supabase returns joined single relations as an object (or array depending on schema inference)
        const venueObj = Array.isArray(c.venues) ? c.venues[0] : c.venues
        return {
          id: c.id,
          name: c.name,
          venueName: venueObj?.name ?? 'Assigned Venue',
          medicalNotes: c.medical_notes,
          dietaryRequirements: c.dietary_requirements,
          todayStatus: statusByChildId[c.id] ?? null,
        }
      })

      setChildren(mapped)
      setLoading(false)
    }

    loadWhanauData()
  }, [today])

  return (
    <section>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.75rem',
        }}
      >
        <h3>Whānau Dashboard — Your Tamariki</h3>
        <span style={{ fontSize: '0.85rem', color: '#4b5563' }}>
          <strong>Today:</strong> {displayDate}
        </span>
      </div>

      {loading ? (
        <p>Loading your tamariki...</p>
      ) : error ? (
        <p style={{ color: '#dc2626' }}>Error loading details: {error}</p>
      ) : children.length === 0 ? (
        <div style={cardStyle}>
          <p>
            No children are currently linked to your parent account. Please
            contact your venue administrator if this looks incorrect.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {children.map((child) => (
            <div key={child.id} style={cardStyle}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <h4>{child.name}</h4>
                  <p
                    style={{
                      color: '#4b5563',
                      fontSize: '0.85rem',
                      marginTop: '0.2rem',
                    }}
                  >
                    <strong>Venue:</strong> {child.venueName}
                  </p>
                </div>

                <span style={getStatusBadgeStyle(child.todayStatus)}>
                  {formatStatusLabel(child.todayStatus)}
                </span>
              </div>

              {(child.medicalNotes ||
                (child.dietaryRequirements &&
                  child.dietaryRequirements !== 'None')) && (
                <div
                  style={{
                    marginTop: '0.75rem',
                    paddingTop: '0.6rem',
                    borderTop: '1px solid #f3f4f6',
                    fontSize: '0.85rem',
                    color: '#4b5563',
                  }}
                >
                  {child.medicalNotes && (
                    <p>
                      <strong>Medical on file:</strong> {child.medicalNotes}
                    </p>
                  )}
                  {child.dietaryRequirements &&
                    child.dietaryRequirements !== 'None' && (
                      <p style={{ marginTop: '0.2rem' }}>
                        <strong>Dietary on file:</strong>{' '}
                        {child.dietaryRequirements}
                      </p>
                    )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function formatStatusLabel(status: AttendanceStatus | null): string {
  if (status === 'present') return 'Checked In (Present)'
  if (status === 'absent') return 'Marked Absent'
  if (status === 'picked-up') return 'Picked Up'
  return 'Awaiting Check-In'
}

function getStatusBadgeStyle(
  status: AttendanceStatus | null,
): React.CSSProperties {
  const stylesByStatus: Record<string, { bg: string; color: string }> = {
    present: { bg: '#dcfce7', color: '#166534' },
    absent: { bg: '#fee2e2', color: '#991b1b' },
    'picked-up': { bg: '#dbeafe', color: '#1e40af' },
    default: { bg: '#f3f4f6', color: '#374151' },
  }

  const chosen = status ? stylesByStatus[status] : stylesByStatus.default

  return {
    padding: '0.3rem 0.7rem',
    borderRadius: '999px',
    background: chosen.bg,
    color: chosen.color,
    fontWeight: 'bold',
    fontSize: '0.8rem',
  }
}

const cardStyle: React.CSSProperties = {
  padding: '1rem 1.25rem',
  background: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
}
