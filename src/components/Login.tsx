import { useState } from 'react'
import {
  LogIn,
  UserPlus,
  ArrowUp,
  Mail,
  Lock,
  KeyRound,
  User,
  Users,
  ShieldCheck,
} from 'lucide-react'
import { supabase } from '../utils/supabaseClient'

type AuthMode = 'signin' | 'signup'
type SignupRoleType = 'whanau' | 'kaimahi'

export default function Login() {
  const [expanded, setExpanded] = useState(false)
  const [mode, setMode] = useState<AuthMode>('signin')
  const [signupType, setSignupType] = useState<SignupRoleType>('whanau')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (signInError) {
      setError(signInError.message)
    }
    setLoading(false)
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    const { error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
          invite_code: inviteCode.trim().toUpperCase(),
        },
      },
    })

    if (signUpError) {
      setError(signUpError.message)
    } else {
      setMessage(
        signupType === 'kaimahi'
          ? 'Kaimahi account created! Check your email to confirm if required, then sign in.'
          : 'Whānau account created! Check your email to confirm if required, then sign in.',
      )
      setMode('signin')
      setInviteCode('')
    }
    setLoading(false)
  }

  return (
    <div className="w-full max-w-md rounded-3xl border-2 border-emerald-400/40 bg-forest-800/90 p-7 text-center shadow-2xl backdrop-blur-md sm:p-9">
      {/* Glowing Circular Logo */}
      <div className="mx-auto mb-5 flex flex-col items-center">
        <div className="logo-glow-ring relative flex h-36 w-36 items-center justify-center rounded-full border-2 border-moss-400 bg-forest-950 p-1.5 sm:h-40 sm:w-40">
          <img
            src="/kintree-logo.png"
            alt="Kintree"
            className="h-full w-full rounded-full object-cover"
          />
        </div>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-moss-300">
          Kintree
        </h1>
        <p className="mt-1.5 max-w-xs text-sm text-emerald-200/75">
          Connected care for tamariki, whānau, and kaimahi.
        </p>
      </div>

      {/* Initial Collapsed State: Login Button Inside the Same Border */}
      {!expanded ? (
        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              setExpanded(true)
              setError(null)
              setMessage(null)
            }}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-moss-300/50 bg-moss-500 px-5 py-3 text-sm font-bold tracking-wide text-forest-950 shadow-md transition hover:bg-moss-400"
          >
            <LogIn className="h-4 w-4" />
            Login
          </button>
        </div>
      ) : (
        /* Expanded State: Sign In / Sign Up Inside That Same Border */
        <div className="mt-4 border-t border-emerald-500/25 pt-5 text-left">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="grid flex-1 grid-cols-2 gap-1.5 rounded-xl border border-emerald-500/20 bg-forest-950/90 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin')
                  setError(null)
                  setMessage(null)
                }}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                  mode === 'signin'
                    ? 'bg-moss-500 text-forest-950'
                    : 'text-emerald-200/80 hover:text-moss-200'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup')
                  setError(null)
                  setMessage(null)
                }}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                  mode === 'signup'
                    ? 'bg-moss-500 text-forest-950'
                    : 'text-emerald-200/80 hover:text-moss-200'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Sign Up
              </button>
            </div>

            <button
              type="button"
              onClick={() => setExpanded(false)}
              title="Collapse login panel"
              aria-label="Collapse login panel"
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/25 bg-forest-950/70 px-2.5 py-2 text-xs font-semibold text-emerald-300/80 transition hover:border-moss-400/50 hover:text-moss-200"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>

          {error && (
            <div className="mb-3.5 rounded-xl border border-rose-400/40 bg-rose-950/70 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-3.5 rounded-xl border border-moss-400/40 bg-emerald-950/80 px-3.5 py-2.5 text-xs font-semibold text-moss-200">
              {message}
            </div>
          )}

          <form
            onSubmit={mode === 'signin' ? handleSignIn : handleSignUp}
            className="space-y-3.5"
          >
            {mode === 'signup' && (
              <>
                {/* Account Role Selector */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-emerald-200">
                    I am registering as
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-emerald-500/20 bg-forest-950/85 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSignupType('whanau')
                        setError(null)
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                        signupType === 'whanau'
                          ? 'bg-emerald-700/80 text-moss-200 shadow-sm'
                          : 'text-emerald-200/70 hover:text-moss-200'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      Whānau / Parent
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSignupType('kaimahi')
                        setError(null)
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                        signupType === 'kaimahi'
                          ? 'bg-emerald-700/80 text-moss-200 shadow-sm'
                          : 'text-emerald-200/70 hover:text-moss-200'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Kaimahi / Staff
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                    <User className="h-3.5 w-3.5 text-moss-400" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                    <KeyRound className="h-3.5 w-3.5 text-moss-400" />
                    {signupType === 'kaimahi'
                      ? 'Kaimahi / Staff Invite Code'
                      : 'Whānau Invite Code'}
                  </label>
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder={
                      signupType === 'kaimahi'
                        ? 'e.g. KAIMAHI2026'
                        : 'e.g. KINTREE2026'
                    }
                    className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm font-semibold text-moss-200 uppercase placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Mail className="h-3.5 w-3.5 text-moss-400" />
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Lock className="h-3.5 w-3.5 text-moss-400" />
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2.5 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-moss-500 px-4 py-2.5 text-sm font-bold text-forest-950 shadow-md transition hover:bg-moss-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mode === 'signin' ? (
                <>
                  <LogIn className="h-4 w-4" />
                  {loading ? 'Signing in...' : 'Sign In'}
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {loading
                    ? 'Creating account...'
                    : signupType === 'kaimahi'
                      ? 'Create Kaimahi Account'
                      : 'Create Whānau Account'}
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
