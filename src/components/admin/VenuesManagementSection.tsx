import { useState } from 'react'
import { Link } from 'react-router'
import { Building2, Plus } from 'lucide-react'
import type { Venue } from '../../models/database'

interface VenuesManagementSectionProps {
  venues: Venue[]
  onCreateVenue: (name: string, address: string | null) => Promise<boolean>
}

export default function VenuesManagementSection({
  venues,
  onCreateVenue,
}: VenuesManagementSectionProps) {
  const [venueName, setVenueName] = useState('')
  const [venueAddress, setVenueAddress] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!venueName.trim()) return

    setSubmitting(true)
    const ok = await onCreateVenue(
      venueName.trim(),
      venueAddress.trim() || null,
    )
    if (ok) {
      setVenueName('')
      setVenueAddress('')
    }
    setSubmitting(false)
  }

  return (
    <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-left shadow-lg">
      <h3 className="mb-3.5 inline-flex items-center gap-2 text-base font-bold text-moss-300">
        <Building2 className="h-4 w-4 text-moss-400" />
        Venues ({venues.length})
      </h3>
      <div className="mb-4 grid gap-2">
        {venues.map((v) => (
          <div
            key={v.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-forest-950/75 px-3.5 py-2.5 text-sm"
          >
            <div>
              <strong className="font-bold text-moss-200">{v.name}</strong>
              {v.address && (
                <span className="text-emerald-200/70"> — {v.address}</span>
              )}
            </div>
            <Link
              to={`/venues/${v.id}`}
              className="text-xs font-bold text-moss-300 hover:text-moss-200"
            >
              Open Roll →
            </Link>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="New venue name (e.g. Porirua East Hub)"
            value={venueName}
            onChange={(e) => setVenueName(e.target.value)}
            className="rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Street address (optional)"
            value={venueAddress}
            onChange={(e) => setVenueAddress(e.target.value)}
            className="rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" />
          {submitting ? 'Adding...' : 'Add Venue'}
        </button>
      </form>
    </section>
  )
}
