import { useState } from 'react'
import { Camera, Phone, Plus, Trash2, UserCheck } from 'lucide-react'
import type {
  AuthorisedPickup,
  Child,
  PickupStatus,
} from '../../models/database'

interface AuthorisedPickupsPanelProps {
  child: Child
  pickups: AuthorisedPickup[]
  onValidationError: (msg: string) => void
  onAddPickup: (payload: {
    name: string
    relationship: string
    phone: string
    photoFile: File
  }) => Promise<boolean>
  onRemovePickup: (pickup: AuthorisedPickup) => Promise<void>
}

function renderStatusBadge(status: PickupStatus) {
  if (status === 'approved') {
    return (
      <span className="rounded-full border border-moss-400/40 bg-moss-500/20 px-2 py-0.5 text-[10px] font-bold text-moss-300 uppercase">
        Approved
      </span>
    )
  }
  if (status === 'declined') {
    return (
      <span className="rounded-full border border-rose-400/40 bg-rose-950/75 px-2 py-0.5 text-[10px] font-bold text-rose-200 uppercase">
        Declined
      </span>
    )
  }
  return (
    <span className="rounded-full border border-amber-400/40 bg-amber-950/75 px-2 py-0.5 text-[10px] font-bold text-amber-200 uppercase">
      Pending Approval
    </span>
  )
}

export default function AuthorisedPickupsPanel({
  child,
  pickups,
  onValidationError,
  onAddPickup,
  onRemovePickup,
}: AuthorisedPickupsPanelProps) {
  const [formOpen, setFormOpen] = useState(false)
  const [name, setName] = useState('')
  const [relationship, setRelationship] = useState('')
  const [phone, setPhone] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function toggleForm() {
    setFormOpen((prev) => !prev)
    setName('')
    setRelationship('')
    setPhone('')
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !relationship.trim() || !phone.trim()) return

    if (!photoFile) {
      onValidationError(
        'A clear photo of the authorised pickup person is required for child safety verification.',
      )
      return
    }

    setSubmitting(true)
    const ok = await onAddPickup({
      name: name.trim(),
      relationship: relationship.trim(),
      phone: phone.trim(),
      photoFile,
    })

    if (ok) {
      setFormOpen(false)
      setName('')
      setRelationship('')
      setPhone('')
      setPhotoFile(null)
      setPhotoPreview(null)
    }
    setSubmitting(false)
  }

  return (
    <div className="mt-4 border-t border-emerald-500/15 pt-4 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-moss-300 uppercase">
          <UserCheck className="h-4 w-4 text-moss-400" />
          Authorised Pickups ({pickups.length})
        </div>

        <button
          type="button"
          onClick={toggleForm}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-moss-400/40 bg-forest-950/80 px-2.5 py-1 text-xs font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-900"
        >
          <Plus className="h-3.5 w-3.5" />
          {formOpen ? 'Close' : 'Add Authorised Pickup'}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-3 space-y-3 rounded-xl border border-moss-400/35 bg-forest-950/80 p-3.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-moss-200">
              Nominate Authorised Pickup for {child.name}
            </span>
            <span className="text-[11px] font-semibold text-amber-300">
              Admin approval required
            </span>
          </div>

          <div className="flex items-center gap-3.5 rounded-lg border border-emerald-500/20 bg-forest-900/70 p-3">
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Pickup person preview"
                className="h-16 w-16 shrink-0 rounded-full border-2 border-moss-400 object-cover object-top shadow-sm"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-950 text-amber-300">
                <Camera className="h-6 w-6" />
              </div>
            )}
            <div>
              <div className="text-xs font-bold text-moss-200">
                Pickup Person Photo *
              </div>
              <p className="text-[11px] text-emerald-200/70">
                Required so kaimahi can verify identity at pick-up.
              </p>
              <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-moss-400/40 bg-forest-950 px-2.5 py-1 text-[11px] font-bold text-moss-300 hover:border-moss-400">
                <Camera className="h-3 w-3" />
                {photoPreview ? 'Change Photo' : 'Choose Photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    setPhotoFile(file)
                    setPhotoPreview(URL.createObjectURL(file))
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-emerald-200">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aunty Mere"
                className="w-full rounded-lg border border-emerald-500/30 bg-forest-900 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-emerald-200">
                Relationship *
              </label>
              <input
                type="text"
                required
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="e.g. Grandmother / Uncle"
                className="w-full rounded-lg border border-emerald-500/30 bg-forest-900 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-emerald-200">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 021 123 4567"
                className="w-full rounded-lg border border-emerald-500/30 bg-forest-900 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="cursor-pointer rounded-lg border border-emerald-500/25 bg-forest-900 px-3 py-1.5 text-xs font-semibold text-emerald-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-moss-500 px-3.5 py-1.5 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {submitting ? 'Submitting...' : 'Submit for Approval'}
            </button>
          </div>
        </form>
      )}

      {pickups.length === 0 ? (
        <p className="mt-2 text-xs text-emerald-200/65">
          No additional authorised pickup people listed yet.
        </p>
      ) : (
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {pickups.map((pickup) => (
            <div
              key={pickup.id}
              className="flex items-center justify-between gap-2.5 rounded-xl border border-emerald-500/20 bg-forest-950/70 p-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={pickup.photoUrl}
                  alt={pickup.name}
                  className="h-14 w-14 shrink-0 rounded-full border-2 border-moss-400/60 object-cover object-top shadow-sm"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-xs font-bold text-moss-200">
                      {pickup.name}
                    </span>
                    {renderStatusBadge(pickup.status)}
                  </div>
                  <div className="text-[11px] text-emerald-200/75">
                    {pickup.relationship}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-emerald-300/75">
                    <Phone className="h-2.5 w-2.5 text-moss-400" />
                    {pickup.phone}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void onRemovePickup(pickup)}
                title="Remove authorised pickup"
                className="shrink-0 cursor-pointer rounded-lg border border-rose-400/30 bg-rose-950/50 p-1.5 text-rose-200 transition hover:bg-rose-900/70"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
