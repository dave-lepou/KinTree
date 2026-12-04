import { useState } from 'react'
import {
  Baby,
  Camera,
  Plus,
  Pencil,
  Save,
  X,
  HeartPulse,
  Utensils,
} from 'lucide-react'
import type { Child, UserProfile, Venue } from '../../models/database'

interface TamaitiManagementSectionProps {
  venues: Venue[]
  parents: UserProfile[]
  members: UserProfile[]
  activeChildren: Child[]
  onValidationError: (msg: string) => void
  onCreateChild: (payload: {
    name: string
    venueId: number
    parentId: string | null
    medicalNotes: string | null
    dietaryRequirements: string | null
    photoFile: File
  }) => Promise<boolean>
  onUpdateChild: (
    child: Child,
    payload: {
      name: string
      venueId: number
      parentId: string | null
      medicalNotes: string | null
      dietaryRequirements: string | null
      photoFile: File | null
    },
  ) => Promise<boolean>
}

export default function TamaitiManagementSection({
  venues,
  parents,
  members,
  activeChildren,
  onValidationError,
  onCreateChild,
  onUpdateChild,
}: TamaitiManagementSectionProps) {
  const [childName, setChildName] = useState('')
  const [selectedVenueId, setSelectedVenueId] = useState<number | ''>('')
  const [selectedParentId, setSelectedParentId] = useState('')
  const [medicalNotes, setMedicalNotes] = useState('')
  const [dietaryRequirements, setDietaryRequirements] = useState('')
  const [childPhotoFile, setChildPhotoFile] = useState<File | null>(null)
  const [childPhotoPreview, setChildPhotoPreview] = useState<string | null>(
    null,
  )
  const [submittingChild, setSubmittingChild] = useState(false)

  const [editingChildId, setEditingChildId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editVenueId, setEditVenueId] = useState<number | ''>('')
  const [editParentId, setEditParentId] = useState('')
  const [editMedical, setEditMedical] = useState('')
  const [editDietary, setEditDietary] = useState('')
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null)
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)

  const effectiveVenueId =
    selectedVenueId !== '' ? selectedVenueId : (venues[0]?.id ?? '')

  async function handleEnrolChild(e: React.FormEvent) {
    e.preventDefault()
    if (!childName.trim() || !effectiveVenueId) return

    if (!childPhotoFile) {
      onValidationError(
        'A photo of the tamaiti is required to complete enrolment.',
      )
      return
    }

    setSubmittingChild(true)
    const ok = await onCreateChild({
      name: childName.trim(),
      venueId: Number(effectiveVenueId),
      parentId: selectedParentId || null,
      medicalNotes: medicalNotes.trim() || null,
      dietaryRequirements: dietaryRequirements.trim() || null,
      photoFile: childPhotoFile,
    })

    if (ok) {
      setChildName('')
      setSelectedParentId('')
      setMedicalNotes('')
      setDietaryRequirements('')
      setChildPhotoFile(null)
      setChildPhotoPreview(null)
    }
    setSubmittingChild(false)
  }

  function startEditing(child: Child) {
    setEditingChildId(child.id)
    setEditName(child.name)
    setEditVenueId(child.venueId || '')
    setEditParentId(child.parentId || '')
    setEditMedical(child.medicalNotes || '')
    setEditDietary(child.dietaryRequirements || '')
    setEditPhotoFile(null)
    setEditPhotoPreview(child.imageUrl || null)
  }

  async function handleSaveEdit(child: Child) {
    if (!editName.trim() || !editVenueId) return

    if (!child.imageUrl && !editPhotoFile) {
      onValidationError('A photo of the tamaiti is required before saving.')
      return
    }

    setSavingEdit(true)
    const ok = await onUpdateChild(child, {
      name: editName.trim(),
      venueId: Number(editVenueId),
      parentId: editParentId || null,
      medicalNotes: editMedical.trim() || null,
      dietaryRequirements: editDietary.trim() || null,
      photoFile: editPhotoFile,
    })

    if (ok) {
      setEditingChildId(null)
      setEditPhotoFile(null)
    }
    setSavingEdit(false)
  }

  return (
    <>
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-left shadow-lg">
        <h3 className="mb-3.5 inline-flex items-center gap-2 text-base font-bold text-moss-300">
          <Baby className="h-4 w-4 text-moss-400" />
          Enrol New Tamaiti (Direct)
        </h3>
        <form onSubmit={handleEnrolChild} className="space-y-3.5">
          <div className="flex items-center gap-3.5 rounded-xl border border-emerald-500/25 bg-forest-950/75 p-3">
            {childPhotoPreview ? (
              <img
                src={childPhotoPreview}
                alt="Tamaiti preview"
                className="h-16 w-16 shrink-0 rounded-full border-2 border-moss-400 object-cover object-top shadow-sm"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-900 text-amber-300">
                <Camera className="h-6 w-6" />
              </div>
            )}

            <div>
              <div className="text-xs font-bold text-moss-200">
                Tamaiti Photo *
              </div>
              <p className="text-[11px] text-emerald-200/70">
                Required so kaimahi can identify every child on the roll.
              </p>
              <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-moss-400/40 bg-forest-900 px-2.5 py-1 text-xs font-bold text-moss-300 transition hover:border-moss-400 hover:bg-forest-800">
                <Camera className="h-3.5 w-3.5" />
                {childPhotoPreview ? 'Change Photo' : 'Upload Tamaiti Photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    setChildPhotoFile(file)
                    setChildPhotoPreview(URL.createObjectURL(file))
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Child&apos;s Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Maia Tūhoe"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Assigned Venue *
              </label>
              <select
                required
                value={effectiveVenueId}
                onChange={(e) => setSelectedVenueId(Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
              >
                <option value="">-- Select Venue --</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Linked Parent / Whānau
              </label>
              <select
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
              >
                <option value="">-- Unlinked (Assign Later) --</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.email})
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
                placeholder="e.g. Asthma inhaler in bag"
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-200">
                Dietary Requirements
              </label>
              <input
                type="text"
                placeholder="e.g. Dairy-free, Halal, Nut allergy"
                value={dietaryRequirements}
                onChange={(e) => setDietaryRequirements(e.target.value)}
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingChild || venues.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            {submittingChild ? 'Enrolling...' : 'Enrol Tamaiti'}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-left shadow-lg">
        <h3 className="mb-3.5 text-base font-bold text-moss-300">
          Active Enrolled Tamariki ({activeChildren.length})
        </h3>

        {activeChildren.length === 0 ? (
          <p className="text-xs text-emerald-200/70 sm:text-sm">
            No active tamariki enrolled yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {activeChildren.map((child) => {
              const venue = venues.find((v) => v.id === child.venueId)
              const parent = members.find((m) => m.id === child.parentId)
              const isEditing = editingChildId === child.id

              return (
                <div
                  key={child.id}
                  className="rounded-xl border border-emerald-500/20 bg-forest-950/75 p-4"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3.5">
                        {editPhotoPreview ? (
                          <img
                            src={editPhotoPreview}
                            alt={editName}
                            className="h-16 w-16 shrink-0 rounded-full border-2 border-moss-400 object-cover object-top shadow-sm"
                          />
                        ) : (
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-900 text-amber-300">
                            <Camera className="h-6 w-6" />
                          </div>
                        )}
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-moss-400/40 bg-forest-900 px-3 py-1.5 text-xs font-bold text-moss-200 transition hover:border-moss-400">
                          <Camera className="h-3.5 w-3.5 text-moss-400" />
                          {editPhotoPreview
                            ? 'Change Tamaiti Photo'
                            : 'Upload Required Photo *'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              setEditPhotoFile(file)
                              setEditPhotoPreview(URL.createObjectURL(file))
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
                      />
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <select
                          value={editVenueId}
                          onChange={(e) =>
                            setEditVenueId(Number(e.target.value))
                          }
                          className="rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
                        >
                          {venues.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editParentId}
                          onChange={(e) => setEditParentId(e.target.value)}
                          className="rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
                        >
                          <option value="">-- Unlinked --</option>
                          {parents.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Medical notes"
                          value={editMedical}
                          onChange={(e) => setEditMedical(e.target.value)}
                          className="rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Dietary requirements"
                          value={editDietary}
                          onChange={(e) => setEditDietary(e.target.value)}
                          className="rounded-xl border border-emerald-500/30 bg-forest-900 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => void handleSaveEdit(child)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-3.5 py-1.5 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {savingEdit ? 'Saving...' : 'Save Changes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingChildId(null)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-forest-900 px-3.5 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-forest-800"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3.5">
                        {child.imageUrl ? (
                          <img
                            src={child.imageUrl}
                            alt={child.name}
                            className="h-16 w-16 shrink-0 rounded-full border-2 border-moss-400/60 object-cover object-top shadow-sm"
                          />
                        ) : (
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-forest-900 text-moss-300">
                            <Baby className="h-7 w-7" />
                          </div>
                        )}

                        <div className="space-y-1">
                          <strong className="text-base font-bold text-moss-200">
                            {child.name}
                          </strong>
                          <p className="text-xs text-emerald-200/75 sm:text-sm">
                            <span className="font-semibold text-moss-300">
                              Venue:
                            </span>{' '}
                            {venue ? venue.name : 'Unassigned'} •{' '}
                            <span className="font-semibold text-moss-300">
                              Whānau:
                            </span>{' '}
                            {parent
                              ? `${parent.name} (${parent.email})`
                              : 'Not linked yet'}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {child.medicalNotes && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-950/60 px-2.5 py-0.5 text-xs font-semibold text-rose-200">
                                <HeartPulse className="h-3.5 w-3.5 text-rose-300" />
                                Medical: {child.medicalNotes}
                              </span>
                            )}
                            {child.dietaryRequirements && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-950/60 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                                <Utensils className="h-3.5 w-3.5 text-amber-300" />
                                Dietary: {child.dietaryRequirements}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => startEditing(child)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl border border-emerald-500/25 bg-forest-900 px-3 py-1.5 text-xs font-bold text-moss-200 transition hover:border-moss-400/50 hover:text-moss-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
