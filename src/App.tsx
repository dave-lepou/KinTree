import { useEffect, useState } from 'react'
import { Link, Outlet } from 'react-router'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './utils/supabaseClient'
import type { UserProfile } from './models/database'
import Login from './components/Login'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState<boolean>(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (!session) {
        setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    async function fetchUserProfile(userId: string) {
      setProfileLoading(true)
      const { data, error } = await supabase
        .from('profiles')
        .select('*, organizations(id, name)')
        .eq('id', userId)
        .single()

      if (error) {
        console.error('Error fetching profile:', error.message)
      } else if (data) {
        setProfile({
          id: data.id,
          organizationId: data.organization_id,
          role: data.role,
          name: data.name,
          email: data.email,
          organizations: data.organizations,
        })
      }
      setProfileLoading(false)
    }

    if (session?.user?.id) {
      fetchUserProfile(session.user.id)
    }
  }, [session])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const isStaffOrAdmin = profile?.role === 'staff' || profile?.role === 'admin'

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h1>Kintree 🌳</h1>
          <p style={{ color: '#666' }}>
            {profile?.organizations?.name ||
              'Multi-Tenant Childcare & Community Management'}
          </p>
        </div>

        {session && (
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              Signed in as:{' '}
              <strong>{profile?.name || session.user.email}</strong>
              {profile?.role && (
                <span style={roleBadgeStyle}>{profile.role.toUpperCase()}</span>
              )}
            </p>
            <button onClick={handleLogout} style={logoutButtonStyle}>
              Log Out
            </button>
          </div>
        )}
      </header>

      {session && profile && (
        <header>
          <nav
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginBottom: '2rem',
            }}
          >
            <Link to="/" style={navButtonStyle}>
              Dashboard
            </Link>
            <Link to="/kidz-zone" style={navButtonStyle}>
              Kidz Zone
            </Link>
            <Link to="/private-feed" style={navButtonStyle}>
              Private Feed
            </Link>
            {isStaffOrAdmin && (
              <Link to="/staff-zone" style={navButtonStyle}>
                Staff Zone
              </Link>
            )}
            {profile.role === 'admin' && (
              <Link to="/admin" style={navButtonStyle}>
                Admin
              </Link>
            )}
          </nav>
        </header>
      )}

      {!session ? (
        <Login />
      ) : profileLoading ? (
        <p>Loading your Kintree profile...</p>
      ) : profile ? (
        <Outlet context={{ profile }} />
      ) : (
        <p>
          No profile found for this account. Please contact your administrator.
        </p>
      )}
    </div>
  )
}

const navButtonStyle: React.CSSProperties = {
  padding: '0.5rem 1rem',
  background: '#2c5e43',
  color: 'white',
  textDecoration: 'none',
  borderRadius: '4px',
  fontSize: '0.9rem',
  fontWeight: 'bold',
}

const logoutButtonStyle: React.CSSProperties = {
  padding: '0.4rem 0.8rem',
  background: '#dc2626',
  color: 'white',
  border: 'none',
  borderRadius: '4px',
  fontSize: '0.85rem',
  fontWeight: 'bold',
  cursor: 'pointer',
}

const roleBadgeStyle: React.CSSProperties = {
  marginLeft: '0.5rem',
  padding: '0.15rem 0.4rem',
  background: '#2c5e43',
  color: 'white',
  borderRadius: '4px',
  fontSize: '0.7rem',
  fontWeight: 'bold',
}
