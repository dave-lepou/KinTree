import {
  Baby,
  Camera,
  CheckCircle2,
  Clock,
  HeartPulse,
  LogOut,
  MapPin,
  Utensils,
  XCircle,
} from 'lucide-react'
import AuthorisedPickupsPanel from './AuthorisedPickupsPanel'
import type {
  AttendanceRecord,
  AttendanceStatus,
  AuthorisedPickup,
  Child,
  Venue,
} from '../../models/database'

interface TamaitiCardProps {
  child: Child
  venue?: Venue
  todayRecord?: AttendanceRecord
  pickups: AuthorisedPickup[]
  isUploadingPhoto: boolean
  onPhotoSelect: (child: Child, file: File) => Promise<void>
  onValidationError: (msg: string) => void
  onAddPickup: (
    child: Child,
    payload: {
      name: string
      relationship: string
      phone: string
      photoFile: File
    },
  ) => Promise<boolean>
  onRemovePickup: (pickup: AuthorisedPickup) => Promise<void>
}

function renderAttendanceBadge(status?: AttendanceStatus) {
  switch (status) {
    case 'present':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-moss-400/40 bg-moss-500/20 px-3 py-1 text-xs font-bold text-moss-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Checked In
        </span>
      )
    case 'picked-up':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-950/70 px-3 py-1 text-xs font-bold text-sky-200">
          <LogOut className="h-3.5 w-3.5" />
          Picked Up
        </span>
      )
    case 'absent':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-950/70 px-3 py-1 text-xs font-bold text-rose-200">
          <XCircle className="h-3.5 w-3.5" />
          Marked Absent
        </span>
      )
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-950/60 px-3 py-1 text-xs font-bold text-amber-200">
          <Clock className="h-3.5 w-3.5" />
          Awaiting Check-In
        </span>
      )
  }
}

export default function TamaitiCard({
  child,
  venue,
  todayRecord,
  pickups,
  isUploadingPhoto,
  onPhotoSelect,
  onValidationError,
  onAddPickup,
  onRemovePickup,
}: TamaitiCardProps) {
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    await onPhotoSelect(child, file)
    e.target.value = ''
  }

  return (
    <article className="rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-5 shadow-md">
      <div className="flex flex-col items-center justify-between gap-3 border-b border-emerald-500/15 pb-4 text-center sm:flex-row sm:text-left">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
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
          <div>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h4 className="text-lg font-bold text-moss-200">{child.name}</h4>
              {child.status === 'pending' && (
                <span className="rounded-full border border-amber-400/40 bg-amber-950/70 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 uppercase">
                  Pending Approval
                </span>
              )}
            </div>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-200/75 sm:text-sm">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-moss-400" />
              {venue ? venue.name : 'Venue pending assignment'}
            </p>
            <div className="mt-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-moss-400/35 bg-forest-950/80 px-2.5 py-1 text-[11px] font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-900">
                <Camera className="h-3 w-3 text-moss-400" />
                {isUploadingPhoto
                  ? 'Uploading...'
                  : child.imageUrl
                    ? 'Change Photo'
                    : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingPhoto}
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <div>{renderAttendanceBadge(todayRecord?.status)}</div>
      </div>

      {(child.medicalNotes || child.dietaryRequirements) && (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {child.medicalNotes && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-950/45 p-3 text-left text-xs text-rose-200 sm:text-sm">
              <div className="mb-1 inline-flex items-center gap-1.5 font-bold text-rose-300">
                <HeartPulse className="h-4 w-4 shrink-0" />
                Medical Notes
              </div>
              <p className="text-rose-100/90">{child.medicalNotes}</p>
            </div>
          )}

          {child.dietaryRequirements && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-950/45 p-3 text-left text-xs text-amber-200 sm:text-sm">
              <div className="mb-1 inline-flex items-center gap-1.5 font-bold text-amber-300">
                <Utensils className="h-4 w-4 shrink-0" />
                Dietary Requirements
              </div>
              <p className="text-amber-100/90">{child.dietaryRequirements}</p>
            </div>
          )}
        </div>
      )}

      <AuthorisedPickupsPanel
        child={child}
        pickups={pickups}
        onValidationError={onValidationError}
        onAddPickup={(payload) => onAddPickup(child, payload)}
        onRemovePickup={onRemovePickup}
      />
    </article>
  )
}
