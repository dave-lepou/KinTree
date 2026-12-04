import { Link, useOutletContext } from 'react-router'
import { Megaphone, ShieldAlert } from 'lucide-react'
import { useStaffZoneData } from '../hooks/useStaffZoneData'
import StaffPostComposer from '../components/staff-zone/StaffPostComposer'
import StaffPostList from '../components/staff-zone/StaffPostList'
import type { UserProfile } from '../models/database'

interface OutletContextType {
  profile: UserProfile
}

export default function StaffZone() {
  const { profile } = useOutletContext<OutletContextType>()
  const isStaffOrAdmin = profile.role === 'staff' || profile.role === 'admin'

  const { venues, posts, loading, error, createPost } = useStaffZoneData(
    profile,
    isStaffOrAdmin,
  )

  if (!isStaffOrAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-400/35 bg-rose-950/60 p-6 text-center text-rose-200 shadow-lg">
        <ShieldAlert className="mx-auto mb-2 h-7 w-7 text-rose-300" />
        <h3 className="text-lg font-bold text-rose-200">Access Restricted</h3>
        <p className="mt-1 text-sm text-rose-200/80">
          The Staff Zone is only available to kaimahi (staff) and admins.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400"
        >
          Back to Dashboard
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
        Loading Staff Zone...
      </div>
    )
  }

  const announcements = posts.filter((p) => p.isAnnouncement)
  const teamMessages = posts.filter((p) => !p.isAnnouncement)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-center shadow-lg sm:text-left">
        <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-moss-300">
          <Megaphone className="h-5 w-5 text-moss-400" />
          Staff Zone
        </h2>
        <p className="mt-1 text-xs text-emerald-200/75 sm:text-sm">
          Internal announcements, shift handovers, and team messaging for staff
          and admins only.
        </p>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/65 p-4 text-center text-sm font-semibold text-rose-200">
          {error}
        </div>
      )}

      <StaffPostComposer
        venues={venues}
        isAdmin={profile.role === 'admin'}
        onCreatePost={createPost}
      />

      <StaffPostList
        variant="announcements"
        posts={announcements}
        venues={venues}
      />

      <StaffPostList variant="messages" posts={teamMessages} venues={venues} />
    </div>
  )
}
