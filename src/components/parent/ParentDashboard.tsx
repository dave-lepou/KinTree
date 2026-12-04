import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Sparkles } from 'lucide-react'
import { useUserProfile } from '../../hooks/useUserProfile'
import { useWhanauData } from '../../hooks/useWhanauData'
import TamaitiEnrolmentForm from './TamaitiEnrolmentForm'
import TamaitiCard from './TamaitiCard'

export default function ParentDashboard() {
  const { profile } = useUserProfile()
  const [enrolOpen, setEnrolOpen] = useState(false)

  const todayStr = new Date().toISOString().split('T')[0]

  const {
    children,
    venues,
    orgVenues,
    attendanceMap,
    pickupsByChild,
    loading,
    error,
    setError,
    successMsg,
    clearFeedback,
    uploadingChildId,
    updateChildPhoto,
    requestEnrolment,
    addAuthorisedPickup,
    removePickup,
  } = useWhanauData(profile.id, profile.organizationId, todayStr)

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
        <h3 className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-moss-300">
          <Sparkles className="h-4 w-4 text-moss-400" />
          My Whānau — Tamariki
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-emerald-300/70">
            Today: {todayStr}
          </span>
          <button
            type="button"
            onClick={() => {
              setEnrolOpen((prev) => !prev)
              clearFeedback()
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-3 py-1.5 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Enrol Tamaiti
            {enrolOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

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

      {enrolOpen && (
        <TamaitiEnrolmentForm
          orgVenues={orgVenues}
          onValidationError={(msg) => setError(msg || null)}
          onSubmit={requestEnrolment}
          onCancel={() => setEnrolOpen(false)}
        />
      )}

      {loading ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
          Loading tamariki details...
        </div>
      ) : children.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/80 p-6 text-center text-sm text-emerald-200/80">
          No tamariki are linked to your profile yet. Click{' '}
          <strong className="text-moss-300">Enrol Tamaiti</strong> above to
          submit an enrolment request with a photo.
        </div>
      ) : (
        <div className="grid gap-4">
          {children.map((child) => (
            <TamaitiCard
              key={child.id}
              child={child}
              venue={child.venueId ? venues[child.venueId] : undefined}
              todayRecord={attendanceMap[child.id]}
              pickups={pickupsByChild[child.id] ?? []}
              isUploadingPhoto={uploadingChildId === child.id}
              onPhotoSelect={updateChildPhoto}
              onValidationError={(msg) => setError(msg || null)}
              onAddPickup={addAuthorisedPickup}
              onRemovePickup={removePickup}
            />
          ))}
        </div>
      )}
    </section>
  )
}
