import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { Venue } from '../models/database'
import ParentDashboard from '../components/ParentDashboard'

export default function Home() {
  const { profile } = useUserProfile()
  const isStaffOrAdmin = profile.role === 'admin' || profile.role === 'staff'
  const [venues, setVenues] = useState<Venue[]>([])
  const [loading, setLoading] = useState<boolean>(isStaffOrAdmin)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isStaffOrAdmin) return

    let cancelled = false

    async function fetchVenues() {
      setError(null)

      if (profile.role === 'admin') {
        const { data, error } = await supabase
          .from('venues')
          .select('id, organization_id, name, address')
          .eq('organization_id', profile.organizationId)
          .order('name')

        if (cancelled) return

        if (error) {
          setError(error.message)
        } else if (data) {
          const mappedVenues: Venue[] = data.map((v) => ({
            id: v.id,
            organizationId: v.organization_id,
            name: v.name,
            address: v.address,
          }))
          setVenues(mappedVenues)
        }
      } else {
        const { data, error } = await supabase
          .from('staff_venues')
          .select('venue_id, venues(id, organization_id, name, address)')
          .eq('profile_id', profile.id)

        if (cancelled) return

        if (error) {
          setError(error.message)
        } else if (data) {
          const mappedVenues: Venue[] = data
            .map((row: any) =>
              Array.isArray(row.venues) ? row.venues[0] : row.venues,
            )
            .filter(Boolean)
            .map((v: any) => ({
              id: v.id,
              organizationId: v.organization_id,
              name: v.name,
              address: v.address,
            }))
            .sort((a: Venue, b: Venue) => a.name.localeCompare(b.name))
          setVenues(mappedVenues)
        }
      }

      setLoading(false)
    }

    void fetchVenues()

    return () => {
      cancelled = true
    }
  }, [isStaffOrAdmin, profile.id, profile.organizationId, profile.role])

  return (
    <div>
      {/* Welcome Banner */}
      <section style={bannerStyle}>
        <h2>Kia ora, {profile.name}! 🎉</h2>
        <p style={{ marginTop: '0.4rem', color: '#1f2937' }}>
          <strong>Organization:</strong>{' '}
          {profile.organizations?.name ?? 'Unassigned'} &nbsp;|&nbsp;
          <strong>Role:</strong> {profile.role}
        </p>
      </section>

      {/* Role-Specific Dashboard Content */}
      {isStaffOrAdmin ? (
        <section>
          <h3 style={{ marginBottom: '0.75rem' }}>
            {profile.role === 'admin'
              ? 'Admin Overview — Your Venues'
              : 'Staff Shift Overview — Assigned Venues'}
          </h3>

          {loading ? (
            <p>Loading venues...</p>
          ) : error ? (
            <p style={{ color: '#dc2626' }}>Error loading venues: {error}</p>
          ) : venues.length === 0 ? (
            <p>
              {profile.role === 'staff'
                ? 'No sites have been assigned to your staff account yet. Ask an admin to assign your venue.'
                : 'No venues found for your organization yet.'}
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {venues.map((venue) => (
                <Link
                  key={venue.id}
                  to={`/venues/${venue.id}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div style={cardStyle}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <h4>{venue.name}</h4>
                      <span
                        style={{
                          color: '#2c5e43',
                          fontWeight: 'bold',
                          fontSize: '0.9rem',
                        }}
                      >
                        Open Roster →
                      </span>
                    </div>
                    <p
                      style={{
                        color: '#4b5563',
                        fontSize: '0.9rem',
                        marginTop: '0.25rem',
                      }}
                    >
                      {venue.address || 'No address listed'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : (
        <ParentDashboard />
      )}
    </div>
  )
}

const bannerStyle: React.CSSProperties = {
  padding: '1.25rem',
  background: '#ecfdf5',
  border: '1px solid #a7f3d0',
  borderRadius: '8px',
  marginBottom: '1.5rem',
}

const cardStyle: React.CSSProperties = {
  padding: '1rem 1.25rem',
  background: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
}
