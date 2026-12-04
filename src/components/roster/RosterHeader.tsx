import { Link } from 'react-router'
import { ArrowLeft, Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Venue } from '../../models/database'

interface RosterHeaderProps {
  venue: Venue | null
  fallbackVenueId: number
  selectedDate: string
  onDateChange: (nextDate: string) => void
}

export default function RosterHeader({
  venue,
  fallbackVenueId,
  selectedDate,
  onDateChange,
}: RosterHeaderProps) {
  function shiftDate(days: number) {
    const base = new Date(`${selectedDate}T12:00:00`)
    base.setDate(base.getDate() + days)
    onDateChange(base.toISOString().split('T')[0])
  }

  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 shadow-lg">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-forest-950/70 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:border-moss-400/50 hover:text-moss-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Venues
        </Link>

        <span className="text-xs font-bold tracking-wider text-moss-400 uppercase">
          Daily Roll Call
        </span>
      </div>

      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="text-center sm:text-left">
          <h2 className="text-xl font-bold text-moss-300 sm:text-2xl">
            {venue?.name || `Venue #${fallbackVenueId}`}
          </h2>
          <p className="mt-0.5 text-xs text-emerald-200/70 sm:text-sm">
            {venue?.address || 'Active roll & safety alerts'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-forest-950/85 p-1.5">
          <button
            type="button"
            onClick={() => shiftDate(-1)}
            aria-label="Previous day"
            className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-emerald-200 transition hover:bg-forest-800 hover:text-moss-300"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5 px-1.5">
            <Calendar className="h-3.5 w-3.5 text-moss-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="bg-transparent text-xs font-semibold text-moss-200 focus:outline-none sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => shiftDate(1)}
            aria-label="Next day"
            className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-emerald-200 transition hover:bg-forest-800 hover:text-moss-300"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
