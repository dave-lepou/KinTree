import { useEffect, useState } from 'react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { Venue } from '../models/database'
import { Link } from 'react-router'

export default function Home() {
  const { profile } = useUserProfile()
  const [venues, setVenues] = useState<Venue[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchVenues() {
      setLoading(true)
      const { data, error } = await supabase
        .from('venues')
        .select('id, organization_id, name, address')
        .order('name')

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
      setLoading(false)
    }

    fetchVenues()
  }, [])

  const isStaffOrAdmin = profile.role === 'admin' || profile.role === 'staff'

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
              : 'Staff Shift Overview — Venues'}
          </h3>

          {loading ? (
            <p>Loading venues...</p>
          ) : error ? (
            <p style={{ color: '#dc2626' }}>Error loading venues: {error}</p>
          ) : venues.length === 0 ? (
            <p>No venues found for your organization yet.</p>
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
        <section>
          <h3 style={{ marginBottom: '0.75rem' }}>Whānau Dashboard</h3>
          <div style={cardStyle}>
            <p>
              Welcome to your parent portal. Here you will see your
              children&apos;s daily check-in status and Kidz Zone updates.
            </p>
          </div>
        </section>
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
