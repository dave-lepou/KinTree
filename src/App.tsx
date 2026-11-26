// src/App.tsx
import { useEffect, useState } from 'react'
import { Link, Outlet } from 'react-router'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './utils/supabaseClient'
import Login from './components/Login'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)

  useEffect(() => {
    // 1. Check if a user is already logged in when the page loads
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    // 2. Listen for any login or logout events in real time
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    // Cleanup listener when component unmounts
    return () => subscription.unsubscribe()
  }, [])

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
            Multi-Tenant Childcare & Community Management App
          </p>
        </div>

        {/* Show logged-in email and Logout button if a session exists */}
        {session && (
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              Signed in as: <strong>{session.user.email}</strong>
            </p>
            <button onClick={handleLogout} style={logoutButtonStyle}>
              Log Out
            </button>
          </div>
        )}
      </header>

      {/* Persistent Navigation */}
      <nav style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
        <Link to="/" style={navButtonStyle}>
          Home
        </Link>
      </nav>

      {/* If not logged in, show Login form; otherwise show welcome message */}
      {!session ? (
        <Login />
      ) : (
        <div
          style={{
            padding: '1.5rem',
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            borderRadius: '8px',
          }}
        >
          <h3>Kia ora! You are logged in. 🎉</h3>
          <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
            User ID: <code>{session.user.id}</code>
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
