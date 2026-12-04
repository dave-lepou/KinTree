import {
  Clock,
  CheckCircle2,
  XCircle,
  UserCheck,
  Baby,
  HeartPulse,
  Utensils,
  Phone,
} from 'lucide-react'
import type {
  AuthorisedPickup,
  Child,
  UserProfile,
  Venue,
} from '../../models/database'

interface PendingApprovalsSectionProps {
  pendingChildren: Child[]
  pendingPickups: AuthorisedPickup[]
  venues: Venue[]
  members: UserProfile[]
  children: Child[]
  onApproveEnrolment: (child: Child) => Promise<void>
  onDeclineEnrolment: (child: Child) => Promise<void>
  onApprovePickup: (pickup: AuthorisedPickup) => Promise<void>
  onDeclinePickup: (pickup: AuthorisedPickup) => Promise<void>
}

export default function PendingApprovalsSection({
  pendingChildren,
  pendingPickups,
  venues,
  members,
  children,
  onApproveEnrolment,
  onDeclineEnrolment,
  onApprovePickup,
  onDeclinePickup,
}: PendingApprovalsSectionProps) {
  return (
    <>
      {pendingChildren.length > 0 && (
        <section className="rounded-2xl border-2 border-amber-400/50 bg-forest-800/95 p-5 shadow-lg">
          <h3 className="mb-3.5 inline-flex items-center gap-2 text-base font-bold text-amber-300 sm:text-lg">
            <Clock className="h-5 w-5" />
            Pending Whānau Enrolment Requests ({pendingChildren.length})
          </h3>
          <div className="flex flex-col gap-3">
            {pendingChildren.map((child) => {
              const venue = venues.find((v) => v.id === child.venueId)
              const parent = members.find((m) => m.id === child.parentId)

              return (
                <div
                  key={child.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-amber-400/30 bg-forest-950/80 p-4 text-left sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    {child.imageUrl ? (
                      <img
                        src={child.imageUrl}
                        alt={child.name}
                        className="h-14 w-14 shrink-0 rounded-full border-2 border-moss-400/60 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-amber-400/40 bg-forest-900 text-amber-300">
                        <Baby className="h-6 w-6" />
                      </div>
                    )}

                    <div className="space-y-1">
                      <strong className="text-base font-bold text-moss-200">
                        {child.name}
                      </strong>
                      <p className="text-xs text-emerald-200/80 sm:text-sm">
                        <span className="font-semibold text-moss-300">
                          Requested Venue:
                        </span>{' '}
                        {venue?.name || 'Unknown'} •{' '}
                        <span className="font-semibold text-moss-300">
                          Parent:
                        </span>{' '}
                        {parent
                          ? `${parent.name} (${parent.email})`
                          : 'Unknown'}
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

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => void onApproveEnrolment(child)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-3.5 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeclineEnrolment(child)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-950/70 px-3.5 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-900/80"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {pendingPickups.length > 0 && (
        <section className="rounded-2xl border-2 border-sky-400/45 bg-forest-800/95 p-5 shadow-lg">
          <h3 className="mb-3.5 inline-flex items-center gap-2 text-base font-bold text-sky-300 sm:text-lg">
            <UserCheck className="h-5 w-5" />
            Pending Authorised Pickup Requests ({pendingPickups.length})
          </h3>
          <div className="flex flex-col gap-3">
            {pendingPickups.map((pickup) => {
              const child = children.find((c) => c.id === pickup.childId)
              const submitter = members.find((m) => m.id === pickup.submittedBy)

              return (
                <div
                  key={pickup.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-sky-400/30 bg-forest-950/80 p-4 text-left sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    <img
                      src={pickup.photoUrl}
                      alt={pickup.name}
                      className="h-14 w-14 shrink-0 rounded-full border-2 border-sky-400/70 object-cover shadow-sm"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-base font-bold text-moss-200">
                          {pickup.name}
                        </strong>
                        <span className="rounded-full border border-sky-400/35 bg-sky-950/75 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                          {pickup.relationship}
                        </span>
                      </div>

                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200/85">
                        <Phone className="h-3.5 w-3.5 text-moss-400" />
                        {pickup.phone}
                      </p>

                      <p className="text-xs text-emerald-200/75">
                        <span className="font-semibold text-moss-300">
                          For Tamaiti:
                        </span>{' '}
                        {child?.name || `Child #${pickup.childId}`} •{' '}
                        <span className="font-semibold text-moss-300">
                          Submitted by:
                        </span>{' '}
                        {submitter
                          ? `${submitter.name} (${submitter.email})`
                          : 'Parent'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => void onApprovePickup(pickup)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-3.5 py-2 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeclinePickup(pickup)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-950/70 px-3.5 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-900/80"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}
