import { useState } from 'react'
import { KeyRound, Save } from 'lucide-react'

interface InviteCodesCardProps {
  initialWhanauCode: string
  initialStaffCode: string
  saving: boolean
  onSave: (whanauCode: string, staffCode: string) => Promise<void>
}

export default function InviteCodesCard({
  initialWhanauCode,
  initialStaffCode,
  saving,
  onSave,
}: InviteCodesCardProps) {
  const [whanauCode, setWhanauCode] = useState(initialWhanauCode)
  const [staffCode, setStaffCode] = useState(initialStaffCode)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await onSave(whanauCode, staffCode)
  }

  return (
    <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-5 text-left shadow-lg">
      <h3 className="inline-flex items-center gap-2 text-base font-bold text-moss-300">
        <KeyRound className="h-4 w-4 text-moss-400" />
        Registration Invite Codes
      </h3>
      <p className="mt-1 mb-4 text-xs text-emerald-200/75 sm:text-sm">
        Use separate codes so parents register as{' '}
        <strong className="text-moss-200">Whānau</strong> and new team members
        onboard directly as{' '}
        <strong className="text-moss-200">Kaimahi / Staff</strong>.
      </p>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Whānau / Parent Invite Code *
            </label>
            <input
              type="text"
              required
              value={whanauCode}
              onChange={(e) => setWhanauCode(e.target.value)}
              placeholder="e.g. KINTREE2026"
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm font-bold tracking-wider text-moss-200 uppercase placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-emerald-200">
              Kaimahi / Staff Invite Code *
            </label>
            <input
              type="text"
              required
              value={staffCode}
              onChange={(e) => setStaffCode(e.target.value)}
              placeholder="e.g. KAIMAHI2026"
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm font-bold tracking-wider text-moss-200 uppercase placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2 text-xs font-bold text-forest-950 transition hover:bg-moss-400 disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Invite Codes'}
        </button>
      </form>
    </section>
  )
}
