import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { useUserProfile } from '../../hooks/useUserProfile'
import { useVenueRoster } from '../../hooks/useVenueRoster'
import RosterHeader from '../../components/roster/RosterHeader'
import RosterChildCard from '../../components/roster/RosterChildCard'

export default function VenueRoster() {
  const { venueId } = useParams<{ venueId: string }>()
  const { profile } = useUserProfile()
  const isStaffOrAdmin = profile.role === 'admin' || profile.role === 'staff'
  const numericVenueId = Number(venueId)

  const [selectedDate, setSelectedDate] = useState<string>(
    () => new Date().toISOString().split('T')[0],
  )

  const {
    venue,
    children,
    attendanceMap,
    pickupsByChild,
    loading,
    savingChildId,
    error,
    setAttendance,
  } = useVenueRoster(numericVenueId, selectedDate, profile.id, isStaffOrAdmin)

  if (!isStaffOrAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-400/35 bg-rose-950/60 p-6 text-center text-rose-200 shadow-lg">
        <ShieldAlert className="mx-auto mb-2 h-7 w-7 text-rose-300" />
        <h2 className="text-lg font-bold text-rose-200">Access Restricted</h2>
        <p className="mt-1 text-sm text-rose-200/80">
          Venue roll calls are only available to kaimahi (staff) and admins.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <RosterHeader
        venue={venue}
        fallbackVenueId={numericVenueId}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
      />

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/65 p-4 text-center text-sm font-semibold text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
          Loading daily roster...
        </div>
      ) : children.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/80 p-6 text-center text-sm text-emerald-200/80">
          No active tamariki assigned to this venue yet.
        </div>
      ) : (
        <div className="grid gap-3.5">
          {children.map((child) => (
            <RosterChildCard
              key={child.id}
              child={child}
              currentStatus={attendanceMap[child.id]?.status}
              isSaving={savingChildId === child.id}
              approvedPickups={pickupsByChild[child.id] ?? []}
              onSetAttendance={setAttendance}
            />
          ))}
        </div>
      )}
    </div>
  )
}
