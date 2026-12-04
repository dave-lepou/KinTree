import { useState } from 'react'
import { Users, Baby, ChevronDown, ChevronRight, Search } from 'lucide-react'
import type { Child, UserProfile } from '../../models/database'

interface WhanauDirectorySectionProps {
  parents: UserProfile[]
  children: Child[]
}

export default function WhanauDirectorySection({
  parents,
  children,
}: WhanauDirectorySectionProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filteredParents = parents.filter((parent) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    const linkedKids = children.filter((c) => c.parentId === parent.id)
    const kidMatch = linkedKids.some((c) => c.name.toLowerCase().includes(q))
    return (
      parent.name.toLowerCase().includes(q) ||
      parent.email.toLowerCase().includes(q) ||
      kidMatch
    )
  })

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-500/25 bg-forest-800/90 shadow-lg">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 p-5 text-left transition hover:bg-forest-800"
      >
        <div className="flex items-center gap-2.5">
          <Users className="h-5 w-5 text-moss-400" />
          <div>
            <h3 className="text-base font-bold text-moss-300">
              Whānau / Parents ({parents.length})
            </h3>
            <p className="text-xs text-emerald-200/70">
              Registered parents &amp; caregivers and their linked tamariki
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
          {parents.length > 5 && (
            <div className="relative mb-3.5">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-emerald-300/60" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search whānau by parent name, email, or tamaiti..."
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 py-2 pr-3.5 pl-9 text-xs text-moss-200 placeholder-emerald-400/45 focus:border-moss-400 focus:outline-none sm:text-sm"
              />
            </div>
          )}

          {filteredParents.length === 0 ? (
            <p className="text-xs text-emerald-200/70 sm:text-sm">
              {parents.length === 0
                ? 'No whānau accounts registered yet.'
                : 'No whānau matched your search.'}
            </p>
          ) : (
            <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
              {filteredParents.map((parent) => {
                const linkedKids = children.filter(
                  (c) => c.parentId === parent.id,
                )
                return (
                  <div
                    key={parent.id}
                    className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-emerald-500/20 bg-forest-950/75 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      {parent.avatarUrl ? (
                        <img
                          src={parent.avatarUrl}
                          alt={parent.name}
                          className="h-11 w-11 shrink-0 rounded-full border border-moss-400/50 object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-forest-900 text-xs font-bold text-moss-300">
                          {parent.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <strong className="text-sm font-bold text-moss-200">
                          {parent.name}
                        </strong>
                        <p className="text-xs text-emerald-200/70">
                          {parent.email}
                          {parent.phone ? ` • ${parent.phone}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {linkedKids.length === 0 ? (
                        <span className="rounded-lg border border-emerald-500/20 bg-forest-900/70 px-2.5 py-0.5 text-xs text-emerald-200/60">
                          No tamariki linked
                        </span>
                      ) : (
                        linkedKids.map((kid) => (
                          <span
                            key={kid.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-moss-400/35 bg-moss-500/15 px-2.5 py-0.5 text-xs font-semibold text-moss-200"
                          >
                            {kid.imageUrl ? (
                              <img
                                src={kid.imageUrl}
                                alt={kid.name}
                                className="h-4 w-4 rounded-full object-cover"
                              />
                            ) : (
                              <Baby className="h-3 w-3 text-moss-300" />
                            )}
                            {kid.name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
