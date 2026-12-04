import { useState } from 'react'
import { UserCheck, MapPin, ChevronDown, ChevronRight } from 'lucide-react'
import type { UserProfile, UserRole, Venue } from '../../models/database'

interface KaimahiManagementSectionProps {
  kaimahiMembers: UserProfile[]
  venues: Venue[]
  staffVenueMap: Record<string, number[]>
  currentUserId: string
  updatingRoleId: string | null
  onRoleChange: (member: UserProfile, newRole: UserRole) => Promise<void>
  onToggleVenue: (memberId: string, venueId: number) => Promise<void>
}

export default function KaimahiManagementSection({
  kaimahiMembers,
  venues,
  staffVenueMap,
  currentUserId,
  updatingRoleId,
  onRoleChange,
  onToggleVenue,
}: KaimahiManagementSectionProps) {
  const [open, setOpen] = useState(true)

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-500/25 bg-forest-800/90 shadow-lg">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 p-5 text-left transition hover:bg-forest-800"
      >
        <div className="flex items-center gap-2.5">
          <UserCheck className="h-5 w-5 text-moss-400" />
          <div>
            <h3 className="text-base font-bold text-moss-300">
              Kaimahi &amp; Admins ({kaimahiMembers.length})
            </h3>
            <p className="text-xs text-emerald-200/70">
              Promote kaimahi to Admin and assign site roll permissions
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/25 bg-forest-950/75 px-2.5 py-1 text-xs font-semibold text-moss-200">
          {open ? (
            <>
              Hide <ChevronDown className="h-4 w-4 text-moss-400" />
            </>
          ) : (
            <>
              Show <ChevronRight className="h-4 w-4 text-moss-400" />
            </>
          )}
        </span>
      </button>

      {open && (
        <div className="border-t border-emerald-500/20 p-5 pt-4 text-left">
          <div className="flex flex-col gap-3">
            {kaimahiMembers.map((member) => {
              const isSelf = member.id === currentUserId
              const isUpdating = updatingRoleId === member.id
              const assignedIds = staffVenueMap[member.id] || []

              return (
                <div
                  key={member.id}
                  className="rounded-xl border border-emerald-500/20 bg-forest-950/75 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      {member.avatarUrl ? (
                        <img
                          src={member.avatarUrl}
                          alt={member.name}
                          className="h-14 w-14 shrink-0 rounded-full border-2 border-moss-400/60 object-cover object-top shadow-sm"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-forest-900 text-sm font-bold text-moss-300">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <strong className="text-sm font-bold text-moss-200">
                          {member.name}
                        </strong>{' '}
                        {isSelf && (
                          <span className="text-xs font-semibold text-moss-400">
                            (You)
                          </span>
                        )}
                        <p className="text-xs text-emerald-200/70">
                          {member.email}
                        </p>
                      </div>
                    </div>

                    <select
                      disabled={isSelf || isUpdating}
                      value={member.role}
                      onChange={(e) =>
                        void onRoleChange(member, e.target.value as UserRole)
                      }
                      className={`rounded-xl border border-emerald-500/30 px-3 py-1.5 text-xs font-bold uppercase focus:border-moss-400 focus:outline-none ${
                        isSelf
                          ? 'cursor-not-allowed bg-forest-900/50 text-emerald-400/50'
                          : 'cursor-pointer bg-forest-900 text-moss-200'
                      }`}
                    >
                      <option value="staff">Staff / Kaimahi</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  {member.role === 'admin' ? (
                    <p className="mt-2.5 text-xs font-medium text-moss-300/85">
                      Full access to all {venues.length} organisation venues
                    </p>
                  ) : (
                    <div className="mt-3 border-t border-emerald-500/15 pt-2.5">
                      <span className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide text-emerald-200/70 uppercase">
                        <MapPin className="h-3 w-3 text-moss-400" />
                        Assigned Sites
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {venues.map((venue) => {
                          const checked = assignedIds.includes(venue.id)
                          return (
                            <label
                              key={venue.id}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                                checked
                                  ? 'border-moss-400/50 bg-moss-500/15 text-moss-200'
                                  : 'border-emerald-500/20 bg-forest-900/70 text-emerald-200/70 hover:border-emerald-400/40'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  void onToggleVenue(member.id, venue.id)
                                }
                                className="accent-moss-500"
                              />
                              {venue.name}
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
