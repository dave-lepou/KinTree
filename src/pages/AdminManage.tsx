import { Link, useOutletContext } from 'react-router'
import { ShieldCheck, ShieldAlert } from 'lucide-react'
import { useAdminData } from '../hooks/useAdminData'
import PendingApprovalsSection from '../components/admin/PendingApprovalSelection'
import InviteCodesCard from '../components/admin/InviteCodesCard'
import KaimahiManagementSection from '../components/admin/KaimahiManagementSection'
import WhanauDirectorySection from '../components/admin/WhanauDirectorySection'
import TamaitiManagementSection from '../components/admin/TamaitiManagementSection'
import VenuesManagementSection from '../components/admin/VenuesManagementSection'
import type { UserProfile } from '../models/database'

interface OutletContextType {
  profile: UserProfile
}

export default function AdminManage() {
  const { profile } = useOutletContext<OutletContextType>()
  const isAdmin = profile.role === 'admin'

  const {
    venues,
    members,
    staffVenueMap,
    children,
    pickups,
    inviteCode,
    staffInviteCode,
    savingCodes,
    updatingRoleId,
    loading,
    error,
    setError,
    successMsg,
    saveInviteCodes,
    updateMemberRole,
    toggleStaffVenue,
    approveEnrolment,
    declineEnrolment,
    approvePickup,
    declinePickup,
    createChild,
    updateChild,
    createVenue,
  } = useAdminData(profile.organizationId, isAdmin)

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-400/35 bg-rose-950/60 p-6 text-center text-rose-200 shadow-lg">
        <ShieldAlert className="mx-auto mb-2 h-7 w-7 text-rose-300" />
        <h2 className="text-lg font-bold text-rose-200">Access Restricted</h2>
        <p className="mt-1 text-sm text-rose-200/80">
          Only organisation administrators can access this page.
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
        Loading administration tools...
      </div>
    )
  }

  const kaimahiMembers = members.filter(
    (m) => m.role === 'staff' || m.role === 'admin',
  )
  const parents = members.filter((m) => m.role === 'parent')
  const pendingChildren = children.filter((c) => c.status === 'pending')
  const activeChildren = children.filter((c) => c.status !== 'pending')
  const pendingPickups = pickups.filter((p) => p.status === 'pending')

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-center shadow-lg sm:text-left">
        <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-moss-300">
          <ShieldCheck className="h-5 w-5 text-moss-400" />
          Admin Management
        </h2>
        <p className="mt-1 text-xs text-emerald-200/75 sm:text-sm">
          Approve whānau enrolments &amp; authorised pickups, manage kaimahi
          roles &amp; site assignments, and configure venues for{' '}
          <strong className="text-moss-200">
            {profile.organizations?.name}
          </strong>
          .
        </p>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/65 px-4 py-3 text-center text-xs font-semibold text-rose-200 sm:text-sm">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-2xl border border-moss-400/40 bg-emerald-950/80 px-4 py-3 text-center text-xs font-semibold text-moss-200 sm:text-sm">
          {successMsg}
        </div>
      )}

      <PendingApprovalsSection
        pendingChildren={pendingChildren}
        pendingPickups={pendingPickups}
        venues={venues}
        members={members}
        children={children}
        onApproveEnrolment={approveEnrolment}
        onDeclineEnrolment={declineEnrolment}
        onApprovePickup={approvePickup}
        onDeclinePickup={declinePickup}
      />

      <InviteCodesCard
        initialWhanauCode={inviteCode}
        initialStaffCode={staffInviteCode}
        saving={savingCodes}
        onSave={(w, s) => saveInviteCodes(w, s, profile.id)}
      />

      <KaimahiManagementSection
        kaimahiMembers={kaimahiMembers}
        venues={venues}
        staffVenueMap={staffVenueMap}
        currentUserId={profile.id}
        updatingRoleId={updatingRoleId}
        onRoleChange={(m, r) => updateMemberRole(m, r, profile.id)}
        onToggleVenue={toggleStaffVenue}
      />

      <WhanauDirectorySection parents={parents} children={children} />

      <TamaitiManagementSection
        venues={venues}
        parents={parents}
        members={members}
        activeChildren={activeChildren}
        onValidationError={setError}
        onCreateChild={createChild}
        onUpdateChild={updateChild}
      />

      <VenuesManagementSection venues={venues} onCreateVenue={createVenue} />
    </div>
  )
}
