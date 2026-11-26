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
    // 1. Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    // 2. Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (!session) {
        setProfile(null) // Clear profile on logout
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // 3. Fetch profile whenever the session user changes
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
      } else {
        setProfile(data as UserProfile)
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

      <nav style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
        <Link to="/" style={navButtonStyle}>
          Home
        </Link>
      </nav>

      {!session ? (
        <Login />
      ) : profileLoading ? (
        <p>Loading your Kintree profile...</p>
      ) : (
        <div
          style={{
            padding: '1.5rem',
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            borderRadius: '8px',
          }}
        >
          <h3>Kia ora, {profile?.name || 'friend'}! 🎉</h3>
          <p style={{ marginTop: '0.5rem' }}>
            <strong>Organization:</strong>{' '}
            {profile?.organizations?.name ?? 'Unassigned'}
          </p>
          <p style={{ marginTop: '0.25rem' }}>
            <strong>Role:</strong> {profile?.role}
          </p>
        </div>
      )}

      <Outlet />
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
