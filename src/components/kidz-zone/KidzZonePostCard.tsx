import { useState } from 'react'
import { Heart, MessageCircle, Send } from 'lucide-react'
import type { Post, PostComment, PostReaction } from '../../models/database'

interface KidzZonePostCardProps {
  post: Post
  currentUserId: string
  reactions: PostReaction[]
  comments: PostComment[]
  onToggleHeart: (postId: number) => Promise<void>
  onAddComment: (postId: number, text: string) => Promise<boolean>
}

export default function KidzZonePostCard({
  post,
  currentUserId,
  reactions,
  comments,
  onToggleHeart,
  onAddComment,
}: KidzZonePostCardProps) {
  const [commentDraft, setCommentDraft] = useState('')
  const hasReacted = reactions.some((r) => r.userId === currentUserId)

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = commentDraft.trim()
    if (!trimmed) return

    const ok = await onAddComment(post.id, trimmed)
    if (ok) {
      setCommentDraft('')
    }
  }

  return (
    <article className="rounded-2xl border border-emerald-500/25 bg-forest-800/85 p-5 shadow-md">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-300/70">
        <span className="font-semibold text-moss-300">{post.authorName}</span>
        <span>
          {new Date(post.createdAt).toLocaleDateString('en-NZ', {
            day: 'numeric',
            month: 'short',
          })}
        </span>
      </div>

      <h3 className="text-lg font-bold text-moss-200">{post.title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-emerald-100/85">
        {post.content}
      </p>

      {post.imageUrl && (
        <img
          src={post.imageUrl}
          alt={post.title}
          className="mt-3.5 max-h-80 w-full rounded-xl border border-emerald-500/20 object-cover"
        />
      )}

      <div className="mt-4 flex items-center gap-3 border-t border-emerald-500/15 pt-3">
        <button
          type="button"
          onClick={() => void onToggleHeart(post.id)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            hasReacted
              ? 'border border-rose-400/40 bg-rose-950/75 text-rose-200'
              : 'border border-emerald-500/20 bg-forest-950/70 text-emerald-200 hover:border-moss-400/40'
          }`}
        >
          <Heart
            className={`h-3.5 w-3.5 ${hasReacted ? 'fill-rose-400 text-rose-400' : ''}`}
          />
          {reactions.length}
        </button>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200/75">
          <MessageCircle className="h-3.5 w-3.5 text-moss-400" />
          {comments.length}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {comments.map((cm) => (
          <div
            key={cm.id}
            className="rounded-xl border border-emerald-500/15 bg-forest-950/65 px-3 py-2 text-xs"
          >
            <span className="font-bold text-moss-300">{cm.authorName}: </span>
            <span className="text-emerald-100/85">{cm.content}</span>
          </div>
        ))}

        <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-1">
          <input
            type="text"
            value={commentDraft}
            onChange={(e) => setCommentDraft(e.target.value)}
            placeholder="Add a supportive kōrero..."
            className="flex-1 rounded-xl border border-emerald-500/25 bg-forest-950/85 px-3 py-1.5 text-xs text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send comment"
            className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-moss-500 px-3 py-1.5 text-forest-950 transition hover:bg-moss-400"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </article>
  )
}
