import { ShieldCheck } from 'lucide-react'
import type { UserProfile, Venue } from '../../models/database'

interface KaimahiDirectoryCardProps {
  organisationName?: string
  teamMembers: UserProfile[]
  venues: Venue[]
}

export default function KaimahiDirectoryCard({
  organisationName,
  teamMembers,
  venues,
}: KaimahiDirectoryCardProps) {
  if (teamMembers.length === 0) return null

  return (
    <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-6 text-left shadow-lg">
      <h3 className="mb-1 inline-flex items-center gap-2 text-lg font-bold text-moss-300">
        <ShieldCheck className="h-5 w-5 text-moss-400" />
        Meet Our Kaimahi &amp; Leadership Team
      </h3>
      <p className="mb-4 text-xs text-emerald-200/75 sm:text-sm">
        Get to know the kaimahi and administrators looking after your tamariki
        at {organisationName}.
      </p>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {teamMembers.map((member) => (
          <div
            key={member.id}
            className="flex flex-col gap-3 rounded-xl border border-emerald-500/20 bg-forest-950/75 p-4"
          >
            <div className="flex items-center gap-3.5">
              {member.avatarUrl ? (
                <img
                  src={member.avatarUrl}
                  alt={member.name}
                  className="h-20 w-20 shrink-0 rounded-full border-2 border-moss-400/70 object-cover object-top shadow-sm"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-forest-900 text-base font-bold text-moss-300">
                  {member.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <h4 className="text-base font-bold text-moss-200">
                  {member.name}
                </h4>
                <span className="inline-block rounded-full border border-emerald-400/30 bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-moss-300 uppercase">
                  {member.role === 'admin' ? 'Admin Lead' : 'Kaimahi'}
                </span>
              </div>
            </div>

            {member.bio && (
              <p className="text-xs leading-relaxed text-emerald-100/85">
                {member.bio}
              </p>
            )}

            {member.role === 'admin' && (member.email || member.phone) && (
              <div className="mt-auto space-y-1 border-t border-emerald-500/15 pt-2 text-[11px] text-emerald-200/75">
                {member.email && <div>Email: {member.email}</div>}
                {member.phone && <div>Phone: {member.phone}</div>}
              </div>
            )}
          </div>
        ))}
      </div>

      {venues.length > 0 && (
        <div className="mt-4 rounded-xl border border-emerald-500/20 bg-forest-950/65 p-3.5">
          <h4 className="mb-1.5 text-xs font-bold tracking-wide text-moss-300 uppercase">
            Our Sites &amp; Addresses
          </h4>
          <div className="space-y-1 text-xs text-emerald-200/80">
            {venues.map((v) => (
              <div key={v.id}>
                <strong className="text-moss-200">{v.name}</strong>
                {v.address ? ` — ${v.address}` : ''}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
