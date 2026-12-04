import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import type { Session } from '@supabase/supabase-js'
import {
  LayoutDashboard,
  Sparkles,
  HeartHandshake,
  Users,
  ShieldCheck,
  UserCircle,
  LogOut,
} from 'lucide-react'
import { supabase } from '../utils/supabaseClient'
import type { UserProfile } from '../models/database'
import Login from '../components/auth/Login'

export default function App() {
  const { pathname } = useLocation()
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
          avatarUrl: data.avatar_url,
          phone: data.phone,
          address: data.address,
          altContacts: data.alt_contacts,
          bio: data.bio,
          organizations: data.organizations,
        })
      }
      setProfileLoading(false)
    }

    if (session?.user?.id) {
      void fetchUserProfile(session.user.id)
    }
  }, [session])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const isStaffOrAdmin = profile?.role === 'staff' || profile?.role === 'admin'

  const navItems = [
    {
      to: '/',
      label: profile?.role === 'parent' ? 'My Whānau' : 'Dashboard',
      icon: LayoutDashboard,
      show: true,
    },
    { to: '/kidz-zone', label: 'Kidz Zone', icon: Sparkles, show: true },
    {
      to: '/private-feed',
      label: 'WhānauZone',
      icon: HeartHandshake,
      show: true,
    },
    {
      to: '/staff-zone',
      label: 'Staff Zone',
      icon: Users,
      show: Boolean(isStaffOrAdmin),
    },
    {
      to: '/profile',
      label: 'My Profile',
      icon: UserCircle,
      show: true,
    },
    {
      to: '/admin',
      label: 'Admin',
      icon: ShieldCheck,
      show: profile?.role === 'admin',
    },
  ].filter((item) => item.show)

  if (!session) {
    return (
      <div className="flex min-h-svh w-full flex-col items-center justify-center bg-gradient-to-b from-forest-950 via-forest-900 to-forest-950 px-4 py-10">
        <Login />
      </div>
    )
  }

  return (
    <div className="min-h-svh w-full bg-gradient-to-b from-forest-950 via-forest-900 to-forest-950 px-4 py-7 sm:px-6">
      <div className="mx-auto flex max-w-4xl flex-col items-center">
        {/* Centred Brand & Session Bar */}
        <header className="mb-5 flex w-full flex-col items-center justify-between gap-4 rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-4 text-center shadow-lg backdrop-blur-xs sm:flex-row sm:px-6 sm:text-left">
          <div className="flex flex-col items-center gap-3.5 sm:flex-row">
            <div className="logo-glow-ring h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-moss-400/80 bg-forest-950 p-0.5">
              <img
                src="/kintree-logo.png"
                alt="Kintree logo"
                className="h-full w-full rounded-full object-cover"
              />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-moss-300">
                Kintree
              </h1>
              <p className="text-xs font-medium text-emerald-300/75 sm:text-sm">
                {profile?.organizations?.name ||
                  'Multi-Tenant Childcare & Community Management'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-end">
            <Link
              to="/profile"
              className="flex items-center gap-3 rounded-xl border border-transparent px-2.5 py-1.5 transition hover:border-emerald-500/30 hover:bg-forest-900/60"
            >
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="h-12 w-12 shrink-0 rounded-full border-2 border-moss-400/80 object-cover object-top shadow-sm"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500/35 bg-forest-950 text-sm font-bold text-moss-300">
                  {(profile?.name || session.user.email || 'U')
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}
              <span className="text-sm font-semibold text-moss-200">
                {profile?.name || session.user.email}
              </span>
              {profile?.role && (
                <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-forest-950/80 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-moss-300 uppercase">
                  {profile.role}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-950/60 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/70"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </button>
          </div>
        </header>

        {/* Centred Role-Gated Navigation */}
        {profile && (
          <nav
            aria-label="Primary navigation"
            className="mb-7 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-emerald-500/20 bg-forest-800/70 p-2"
          >
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.to === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.to)

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-moss-500 text-forest-950 shadow-sm'
                      : 'text-emerald-200/85 hover:bg-forest-700 hover:text-moss-200'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        )}

        {/* Centred Main Content */}
        <main className="w-full">
          {profileLoading ? (
            <div className="mx-auto max-w-md rounded-2xl border border-emerald-500/25 bg-forest-800/80 p-8 text-center text-sm text-emerald-200">
              Loading your Kintree profile...
            </div>
          ) : profile ? (
            <Outlet context={{ profile }} />
          ) : (
            <div className="mx-auto max-w-md rounded-2xl border border-amber-400/35 bg-amber-950/50 p-6 text-center text-sm text-amber-200">
              No profile found for this account. Please contact your
              administrator.
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
