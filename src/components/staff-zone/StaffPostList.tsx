import { MapPin, MessageSquare, Pin } from 'lucide-react'
import type { Venue } from '../../models/database'
import type { StaffPost } from '../../hooks/useStaffZoneData'

interface StaffPostListProps {
  variant: 'announcements' | 'messages'
  posts: StaffPost[]
  venues: Venue[]
}

export default function StaffPostList({
  variant,
  posts,
  venues,
}: StaffPostListProps) {
  const isAnnouncementList = variant === 'announcements'

  return (
    <section
      className={
        isAnnouncementList
          ? 'rounded-2xl border border-amber-400/30 bg-forest-800/90 p-5 shadow-lg'
          : 'rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 shadow-lg'
      }
    >
      <h3
        className={
          isAnnouncementList
            ? 'mb-3 inline-flex items-center gap-2 text-base font-bold text-amber-300'
            : 'mb-3 inline-flex items-center gap-2 text-base font-bold text-moss-300'
        }
      >
        {isAnnouncementList ? (
          <>
            <Pin className="h-4 w-4" />
            Staff Announcements ({posts.length})
          </>
        ) : (
          <>
            <MessageSquare className="h-4 w-4 text-moss-400" />
            Team Messages ({posts.length})
          </>
        )}
      </h3>

      {posts.length === 0 ? (
        <p className="text-xs text-emerald-200/70 sm:text-sm">
          {isAnnouncementList
            ? 'No announcements pinned right now.'
            : 'No team messages yet. Start the kōrero above!'}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {posts.map((post) => {
            const venueName = venues.find((v) => v.id === post.venueId)?.name
            return (
              <article
                key={post.id}
                className={
                  isAnnouncementList
                    ? 'rounded-xl border border-amber-400/35 bg-amber-950/35 p-4 text-left'
                    : 'rounded-xl border border-emerald-500/20 bg-forest-950/75 p-4 text-left'
                }
              >
                <div
                  className={
                    isAnnouncementList
                      ? 'flex flex-wrap items-center gap-1.5 text-xs text-amber-200/80'
                      : 'flex flex-wrap items-center gap-1.5 text-xs text-emerald-300/70'
                  }
                >
                  <span
                    className={
                      isAnnouncementList
                        ? 'font-bold text-amber-300'
                        : 'font-bold text-moss-300'
                    }
                  >
                    {post.authorName}
                  </span>
                  <span>({post.authorRole})</span>
                  {venueName && (
                    <span className="inline-flex items-center gap-1">
                      •{' '}
                      <MapPin
                        className={
                          isAnnouncementList
                            ? 'h-3 w-3'
                            : 'h-3 w-3 text-moss-400'
                        }
                      />{' '}
                      {venueName}
                    </span>
                  )}
                  <span>
                    • {new Date(post.createdAt).toLocaleString('en-NZ')}
                  </span>
                </div>
                <h4 className="mt-1.5 text-base font-bold text-moss-200">
                  {post.title}
                </h4>
                <p
                  className={
                    isAnnouncementList
                      ? 'mt-1 text-sm whitespace-pre-wrap text-emerald-100/90'
                      : 'mt-1 text-sm whitespace-pre-wrap text-emerald-100/85'
                  }
                >
                  {post.content}
                </p>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
