import { useState } from 'react'
import { Camera, Plus } from 'lucide-react'
import type { Venue } from '../../models/database'

interface TamaitiEnrolmentFormProps {
  orgVenues: Venue[]
  onValidationError: (msg: string) => void
  onSubmit: (payload: {
    name: string
    venueId: number
    medicalNotes: string | null
    dietaryRequirements: string | null
    photoFile: File
  }) => Promise<boolean>
  onCancel: () => void
}

export default function TamaitiEnrolmentForm({
  orgVenues,
  onValidationError,
  onSubmit,
  onCancel,
}: TamaitiEnrolmentFormProps) {
  const [name, setName] = useState('')
  const [selectedVenueId, setSelectedVenueId] = useState<number | ''>('')
  const [medicalNotes, setMedicalNotes] = useState('')
  const [dietary, setDietary] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const effectiveVenueId =
    selectedVenueId !== '' ? selectedVenueId : (orgVenues[0]?.id ?? '')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !effectiveVenueId) return

    if (!photoFile) {
      onValidationError(
        'A photo of your tamaiti is required to complete enrolment.',
      )
      return
    }

    setSubmitting(true)
    const ok = await onSubmit({
      name: name.trim(),
      venueId: Number(effectiveVenueId),
      medicalNotes: medicalNotes.trim() || null,
      dietaryRequirements: dietary.trim() || null,
      photoFile,
    })

    if (ok) {
      setName('')
      setMedicalNotes('')
      setDietary('')
      setPhotoFile(null)
      setPhotoPreview(null)
      onCancel()
    }
    setSubmitting(false)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3.5 rounded-2xl border-2 border-moss-400/40 bg-forest-800/95 p-5 text-left shadow-lg"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-base font-bold text-moss-300">
          Request Tamaiti Enrolment
        </h4>
        <span className="text-[11px] font-semibold text-amber-300">
          Photo required
        </span>
      </div>

      <div className="flex items-center gap-3.5 rounded-xl border border-emerald-500/25 bg-forest-950/75 p-3">
        {photoPreview ? (
          <img
            src={photoPreview}
            alt="New tamaiti preview"
            className="h-16 w-16 shrink-0 rounded-full border-2 border-moss-400 object-cover object-top shadow-sm"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-900 text-amber-300">
            <Camera className="h-6 w-6" />
          </div>
        )}

        <div>
          <div className="text-xs font-bold text-moss-200">Tamaiti Photo *</div>
          <p className="text-[11px] text-emerald-200/70">
            Required for child safety and roll call identification.
          </p>
          <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-moss-400/40 bg-forest-900 px-2.5 py-1 text-xs font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-800">
            <Camera className="h-3.5 w-3.5" />
            {photoPreview ? 'Change Photo' : 'Choose Photo'}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) return
                setPhotoFile(file)
                setPhotoPreview(URL.createObjectURL(file))
                onValidationError('')
              }}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-emerald-200">
            Tamaiti Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ariki Lepou"
            className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-emerald-200">
            Preferred Venue *
          </label>
          <select
            required
            value={effectiveVenueId}
            onChange={(e) => setSelectedVenueId(Number(e.target.value))}
            className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
          >
            <option value="">-- Select Venue --</option>
            {orgVenues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-emerald-200">
            Medical Notes
          </label>
          <input
            type="text"
            value={medicalNotes}
            onChange={(e) => setMedicalNotes(e.target.value)}
            placeholder="e.g. Inhaler in bag"
            className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-emerald-200">
            Dietary Requirements
          </label>
          <input
            type="text"
            value={dietary}
            onChange={(e) => setDietary(e.target.value)}
            placeholder="e.g. No nuts, dairy-free"
            className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-xl border border-emerald-500/25 bg-forest-950/75 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-forest-900"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || orgVenues.length === 0}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" />
          {submitting ? 'Submitting...' : 'Submit Enrolment'}
        </button>
      </div>
    </form>
  )
}
