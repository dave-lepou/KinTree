import { useState } from 'react'
import { Image as ImageIcon, Send } from 'lucide-react'

interface KidzZoneComposerProps {
  onCreatePost: (payload: {
    title: string
    content: string
    imageUrl: string | null
  }) => Promise<boolean>
  onSuccess: () => void
}

export default function KidzZoneComposer({
  onCreatePost,
  onSuccess,
}: KidzZoneComposerProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return

    setSubmitting(true)
    const ok = await onCreatePost({
      title: title.trim(),
      content: content.trim(),
      imageUrl: imageUrl.trim() || null,
    })

    if (ok) {
      setTitle('')
      setContent('')
      setImageUrl('')
      onSuccess()
    }
    setSubmitting(false)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3.5 rounded-2xl border border-moss-400/40 bg-forest-800/95 p-5 shadow-xl"
    >
      <h3 className="text-base font-bold text-moss-300">
        Share a Kidz Zone Moment
      </h3>

      <div>
        <label className="mb-1 block text-xs font-semibold text-emerald-200">
          Headline
        </label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Afternoon kapa haka & obstacle course"
          className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-emerald-200">
          What happened today?
        </label>
        <textarea
          required
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Share highlights from the session..."
          className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
          <ImageIcon className="h-3.5 w-3.5 text-moss-400" />
          Photo URL (optional)
        </label>
        <input
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://..."
          className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
        />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          {submitting ? 'Publishing...' : 'Publish to Kidz Zone'}
        </button>
      </div>
    </form>
  )
}
