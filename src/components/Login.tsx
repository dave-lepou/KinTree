import { supabase } from '../utils/supabaseClient.ts'
import { useState } from 'react'

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [name, setName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword(
        {
          email,
          password,
        },
      )

      if (authError) throw authError

      setMessage(`Success!! Logged in as: ${data.user?.email}`)
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred during login',
      )
    } finally {
      setLoading(false)
    }
  }

  const handleSignUp = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      if (!name.trim() || !inviteCode.trim()) {
        throw new Error('Please enter your full name and centre invite code.')
      }

      // 1. Create Supabase Auth user
      const { data: signUpData, error: signUpError } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
        })

      if (signUpError) throw signUpError
      if (!signUpData.user) {
        throw new Error('Sign up succeeded, but no user was returned.')
      }

      // 2. Verify invite code & create parent profile via RPC
      const { error: rpcError } = await supabase.rpc(
        'register_parent_with_invite_code',
        {
          p_user_id: signUpData.user.id,
          p_name: name.trim(),
          p_email: email.trim(),
          p_invite_code: inviteCode.trim(),
        },
      )

      if (rpcError) {
        // Sign out if invite code was invalid so they aren't stuck with a profile-less session
        await supabase.auth.signOut()
        throw new Error(rpcError.message)
      }

      setMessage('Nau mai! Your whānau account has been created.')
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred during sign up',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        maxWidth: '420px',
        margin: '2rem auto',
        padding: '2rem',
        border: '1px solid #d1d5db',
        borderRadius: '8px',
        background: '#f9fafb',
      }}
    >
      <h2>{isSignUp ? 'Whānau Registration 🌱' : 'Kintree Sign In 🔐'}</h2>
      <p style={{ fontSize: '0.88rem', color: '#555', marginTop: '0.25rem' }}>
        {isSignUp
          ? 'Enter the invite code provided by your after-school centre.'
          : 'Sign in as Staff, Admin, or Whānau.'}
      </p>

      <form
        onSubmit={isSignUp ? handleSignUp : handleLogin}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          marginTop: '1.25rem',
        }}
      >
        {isSignUp && (
          <>
            <div>
              <label style={labelStyle}>Centre Invite Code:</label>
              <input
                type="text"
                placeholder="e.g. KINTREE2026"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Your Full Name:</label>
              <input
                type="text"
                placeholder="e.g. Aroha Williams"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={inputStyle}
              />
            </div>
          </>
        )}

        <div>
          <label style={labelStyle}>Email:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Password:</label>
          <input
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '0.75rem',
            background: '#2c5e43',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          {loading
            ? isSignUp
              ? 'Creating Account...'
              : 'Logging in...'
            : isSignUp
              ? 'Register with Invite Code'
              : 'Log In'}
        </button>
      </form>

      <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp)
            setError(null)
            setMessage(null)
          }}
          style={{
            background: 'none',
            border: 'none',
            color: '#2c5e43',
            textDecoration: 'underline',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '0.9rem',
          }}
        >
          {isSignUp
            ? 'Already have an account? Log in'
            : 'New whānau? Register with an Invite Code'}
        </button>
      </div>

      {message && (
        <p style={{ color: '#16a34a', marginTop: '1rem', fontWeight: 'bold' }}>
          {message}
        </p>
      )}
      {error && (
        <p style={{ color: 'red', marginTop: '1rem' }}>
          <strong>Error:</strong> {error}
        </p>
      )}
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: '0.4rem',
  fontWeight: 'bold',
  fontSize: '0.9rem',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.5rem',
  borderRadius: '4px',
  border: '1px solid #ccc',
  boxSizing: 'border-box',
}
