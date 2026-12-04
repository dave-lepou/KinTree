import {
  Baby,
  CheckCircle2,
  HeartPulse,
  LogOut,
  Phone,
  UserCheck,
  Utensils,
  XCircle,
} from 'lucide-react'
import type {
  AttendanceStatus,
  AuthorisedPickup,
  Child,
} from '../../models/database'

interface RosterChildCardProps {
  child: Child
  currentStatus?: AttendanceStatus
  isSaving: boolean
  approvedPickups: AuthorisedPickup[]
  onSetAttendance: (childId: number, status: AttendanceStatus) => Promise<void>
}

export default function RosterChildCard({
  child,
  currentStatus,
  isSaving,
  approvedPickups,
  onSetAttendance,
}: RosterChildCardProps) {
  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-4 shadow-md sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          {child.imageUrl ? (
            <img
              src={child.imageUrl}
              alt={child.name}
              className="h-20 w-20 shrink-0 rounded-full border-2 border-moss-400/70 object-cover object-top shadow-md"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-moss-400/35 bg-forest-950 text-moss-300">
              <Baby className="h-8 w-8" />
            </div>
          )}

          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-moss-200">{child.name}</h3>

            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              {child.medicalNotes && (
                <p className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-950/60 px-2.5 py-1 text-xs font-semibold text-rose-200">
                  <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                  Medical: {child.medicalNotes}
                </p>
              )}

              {child.dietaryRequirements && (
                <p className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-950/60 px-2.5 py-1 text-xs font-semibold text-amber-200">
                  <Utensils className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  Dietary: {child.dietaryRequirements}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void onSetAttendance(child.id, 'present')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              currentStatus === 'present'
                ? 'bg-moss-500 text-forest-950 shadow-sm'
                : 'border border-emerald-500/25 bg-forest-950/80 text-emerald-200 hover:border-moss-400/50 hover:text-moss-300'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Present
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void onSetAttendance(child.id, 'absent')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              currentStatus === 'absent'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'border border-emerald-500/25 bg-forest-950/80 text-emerald-200 hover:border-rose-400/50 hover:text-rose-200'
            }`}
          >
            <XCircle className="h-3.5 w-3.5" />
            Absent
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void onSetAttendance(child.id, 'picked-up')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              currentStatus === 'picked-up'
                ? 'bg-sky-500 text-forest-950 shadow-sm'
                : 'border border-emerald-500/25 bg-forest-950/80 text-emerald-200 hover:border-sky-400/50 hover:text-sky-200'
            }`}
          >
            <LogOut className="h-3.5 w-3.5" />
            Picked Up
          </button>
        </div>
      </div>

      {approvedPickups.length > 0 && (
        <div className="mt-3.5 border-t border-emerald-500/15 pt-3 text-left">
          <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-sky-300 uppercase">
            <UserCheck className="h-3.5 w-3.5" />
            Authorised Pickups ({approvedPickups.length})
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {approvedPickups.map((pickup) => (
              <div
                key={pickup.id}
                className="flex items-center gap-3 rounded-xl border border-sky-400/25 bg-forest-950/75 px-3 py-2"
              >
                <img
                  src={pickup.photoUrl}
                  alt={pickup.name}
                  className="h-14 w-14 shrink-0 rounded-full border-2 border-sky-400/60 object-cover object-top shadow-sm"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-moss-200">
                    {pickup.name}{' '}
                    <span className="font-normal text-sky-300">
                      ({pickup.relationship})
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-emerald-200/80">
                    <Phone className="h-2.5 w-2.5 text-moss-400" />
                    {pickup.phone}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
