import { useState } from 'react'
import { Plus, Sparkles } from 'lucide-react'
import { useUserProfile } from '../hooks/useUserProfile'
import { useKidzZoneFeed } from '../hooks/uesKidzZoneFeed'
import KidzZoneComposer from '../components/kidz-zone/KidzZoneComposer'
import KidzZonePostCard from '../components/kidz-zone/KidzZonePostCard'

export default function KidzZone() {
  const { profile } = useUserProfile()
  const canPost = profile.role === 'admin' || profile.role === 'staff'
  const [showComposer, setShowComposer] = useState(false)

  const {
    posts,
    reactionsByPost,
    commentsByPost,
    loading,
    error,
    createPost,
    toggleHeart,
    addComment,
  } = useKidzZoneFeed(profile.id, profile.name)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-center shadow-lg sm:flex-row sm:text-left">
        <div>
          <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-moss-300">
            <Sparkles className="h-5 w-5 text-moss-400" />
            Kidz Zone
          </h2>
          <p className="mt-1 text-xs text-emerald-200/75 sm:text-sm">
            Daily mahi, games, and celebration moments with tamariki.
          </p>
        </div>

        {canPost && (
          <button
            type="button"
            onClick={() => setShowComposer((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2.5 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400"
          >
            <Plus className="h-4 w-4" />
            {showComposer ? 'Close Post' : 'New Update'}
          </button>
        )}
      </div>

      {showComposer && canPost && (
        <KidzZoneComposer
          onCreatePost={createPost}
          onSuccess={() => setShowComposer(false)}
        />
      )}

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-950/65 p-4 text-center text-sm font-semibold text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/75 p-6 text-center text-sm text-emerald-200/80">
          Loading Kidz Zone updates...
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-forest-800/80 p-6 text-center text-sm text-emerald-200/80">
          No Kidz Zone posts yet. Check back soon for tamariki highlights!
        </div>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => (
            <KidzZonePostCard
              key={post.id}
              post={post}
              currentUserId={profile.id}
              reactions={reactionsByPost[post.id] ?? []}
              comments={commentsByPost[post.id] ?? []}
              onToggleHeart={toggleHeart}
              onAddComment={addComment}
            />
          ))}
        </div>
      )}
    </div>
  )
}
