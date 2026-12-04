import { useState } from 'react'
import { Pin, Send } from 'lucide-react'
import type { Venue } from '../../models/database'

interface StaffPostComposerProps {
  venues: Venue[]
  isAdmin: boolean
  onCreatePost: (payload: {
    venueId: number | null
    title: string
    content: string
    isAnnouncement: boolean
  }) => Promise<boolean>
}

export default function StaffPostComposer({
  venues,
  isAdmin,
  onCreatePost,
}: StaffPostComposerProps) {
  const [selectedVenueId, setSelectedVenueId] = useState<number | ''>('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isAnnouncement, setIsAnnouncement] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const effectiveVenueId =
    selectedVenueId !== '' ? selectedVenueId : (venues[0]?.id ?? '')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return

    setSubmitting(true)
    const ok = await onCreatePost({
      venueId: effectiveVenueId ? Number(effectiveVenueId) : null,
      title: title.trim(),
      content: content.trim(),
      isAnnouncement: isAdmin ? isAnnouncement : false,
    })

    if (ok) {
      setTitle('')
      setContent('')
      setIsAnnouncement(false)
    }
    setSubmitting(false)
  }

  return (
    <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 shadow-lg">
      <h3 className="mb-3.5 text-base font-bold text-moss-300">Post to Team</h3>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {venues.length > 0 && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Site / Venue Context
            </label>
            <select
              value={effectiveVenueId}
              onChange={(e) =>
                setSelectedVenueId(e.target.value ? Number(e.target.value) : '')
              }
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
            >
              <option value="">All Assigned / General</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-emerald-200">
            Subject / Title *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Afternoon tea allergy check or van arrival update"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-emerald-200">
            Message *
          </label>
          <textarea
            required
            rows={3}
            placeholder="Share shift notes, updates, or reminders with the team..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
        </div>

        {isAdmin && (
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-moss-200 sm:text-sm">
            <input
              type="checkbox"
              checked={isAnnouncement}
              onChange={(e) => setIsAnnouncement(e.target.checked)}
              className="h-4 w-4 accent-moss-500"
            />
            <Pin className="h-3.5 w-3.5 text-amber-300" />
            Pin as Official Staff Announcement
          </label>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Posting...' : 'Post Message'}
          </button>
        </div>
      </form>
    </section>
  )
}
