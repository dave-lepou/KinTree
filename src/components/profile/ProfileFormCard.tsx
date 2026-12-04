import { useState } from 'react'
import {
  Building2,
  Camera,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Save,
  UserCheck,
  Users,
} from 'lucide-react'
import type { UserProfile, Venue } from '../../models/database'
import type {
  FreshProfileDetails,
  SaveProfileInput,
} from '../../hooks/useProfilePageData'

interface ProfileFormCardProps {
  profile: UserProfile
  freshProfile: FreshProfileDetails | null
  venues: Venue[]
  onSaveProfile: (
    input: SaveProfileInput,
  ) => Promise<{ ok: boolean; error?: string; avatarUrl?: string | null }>
  onPhotoStateChange: (hasAvatar: boolean, hasFile: boolean) => void
}

export default function ProfileFormCard({
  profile,
  freshProfile,
  venues,
  onSaveProfile,
  onPhotoStateChange,
}: ProfileFormCardProps) {
  const initialName = freshProfile?.name ?? profile.name
  const initialPhone = freshProfile?.phone ?? (profile.phone || '')
  const initialAddress = freshProfile?.address ?? (profile.address || '')
  const initialAltContacts =
    freshProfile?.altContacts ?? (profile.altContacts || '')
  const initialBio = freshProfile?.bio ?? (profile.bio || '')
  const initialAvatarUrl =
    freshProfile !== null ? freshProfile.avatarUrl : profile.avatarUrl || null

  const [nameDraft, setNameDraft] = useState<string | null>(null)
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null)
  const [addressDraft, setAddressDraft] = useState<string | null>(null)
  const [altContactsDraft, setAltContactsDraft] = useState<string | null>(null)
  const [bioDraft, setBioDraft] = useState<string | null>(null)
  const [avatarOverride, setAvatarOverride] = useState<
    string | null | undefined
  >(undefined)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [objectPreviewUrl, setObjectPreviewUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const name = nameDraft ?? initialName
  const phone = phoneDraft ?? initialPhone
  const address = addressDraft ?? initialAddress
  const altContacts = altContactsDraft ?? initialAltContacts
  const bio = bioDraft ?? initialBio
  const avatarUrl =
    avatarOverride !== undefined ? avatarOverride : initialAvatarUrl
  const previewUrl = objectPreviewUrl ?? avatarUrl

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const nextPreview = URL.createObjectURL(file)
    setSelectedFile(file)
    setObjectPreviewUrl(nextPreview)
    setError(null)
    onPhotoStateChange(Boolean(avatarUrl), true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    if (!avatarUrl && !selectedFile) {
      setError('A profile photo is required to complete your profile.')
      return
    }

    if (profile.role === 'parent' && (!phone.trim() || !address.trim())) {
      setError(
        'Phone number and home address are required for whānau profiles.',
      )
      return
    }

    setSaving(true)
    const result = await onSaveProfile({
      name,
      phone,
      address,
      altContacts,
      bio,
      avatarUrl,
      selectedFile,
    })

    if (!result.ok) {
      setError(result.error ?? 'Could not save profile.')
    } else {
      const nextAvatar = result.avatarUrl ?? avatarUrl
      setAvatarOverride(nextAvatar)
      setSelectedFile(null)
      setObjectPreviewUrl(null)
      setNameDraft(null)
      setPhoneDraft(null)
      setAddressDraft(null)
      setAltContactsDraft(null)
      setBioDraft(null)
      setSuccessMsg('Profile saved! Your photo and details are up to date.')
      onPhotoStateChange(Boolean(nextAvatar), false)
    }

    setSaving(false)
  }

  return (
    <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-6 text-left shadow-lg">
      <div className="mb-5 flex flex-col items-center gap-5 border-b border-emerald-500/20 pb-5 sm:flex-row">
        <div className="relative">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={name}
              className="h-28 w-28 rounded-full border-2 border-moss-400 object-cover object-top shadow-md"
            />
          ) : (
            <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-950 text-amber-300">
              <Camera className="h-9 w-9" />
            </div>
          )}
        </div>

        <div className="text-center sm:text-left">
          <h2 className="text-xl font-bold text-moss-300 sm:text-2xl">
            My Profile
          </h2>
          <p className="mt-0.5 text-xs text-emerald-200/75 sm:text-sm">
            Role:{' '}
            <span className="font-bold text-moss-200 uppercase">
              {profile.role}
            </span>{' '}
            • {profile.organizations?.name}
          </p>

          <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-moss-400/40 bg-forest-950/85 px-3.5 py-1.5 text-xs font-bold text-moss-200 transition hover:border-moss-400 hover:bg-forest-900">
            <Camera className="h-3.5 w-3.5 text-moss-400" />
            {previewUrl ? 'Change Photo *' : 'Upload Required Photo *'}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-400/40 bg-rose-950/70 px-4 py-3 text-xs font-semibold text-rose-200 sm:text-sm">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mb-4 rounded-xl border border-moss-400/40 bg-emerald-950/80 px-4 py-3 text-xs font-semibold text-moss-200 sm:text-sm">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
              <UserCheck className="h-3.5 w-3.5 text-moss-400" />
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 focus:border-moss-400 focus:outline-none"
            />
          </div>

          {profile.role !== 'staff' && (
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Mail className="h-3.5 w-3.5 text-moss-400" />
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={profile.email}
                className="w-full cursor-not-allowed rounded-xl border border-emerald-500/20 bg-forest-950/50 px-3.5 py-2 text-sm text-emerald-300/65"
              />
            </div>
          )}
        </div>

        {profile.role === 'parent' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <Phone className="h-3.5 w-3.5 text-moss-400" />
                  Primary Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder="e.g. 021 123 4567"
                  className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <MapPin className="h-3.5 w-3.5 text-moss-400" />
                  Home Address *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddressDraft(e.target.value)}
                  placeholder="e.g. 14 Kauri Street, Lower Hutt"
                  className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Users className="h-3.5 w-3.5 text-moss-400" />
                Alternative Contact Numbers
              </label>
              <textarea
                rows={2}
                value={altContacts}
                onChange={(e) => setAltContactsDraft(e.target.value)}
                placeholder="e.g. Grandad Wiremu: 027 555 8899 • Aunty Aroha: 022 444 1122"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>
          </>
        )}

        {profile.role === 'staff' && (
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
              <HeartHandshake className="h-3.5 w-3.5 text-moss-400" />
              Kaimahi Bio (Visible to Whānau)
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Share a little about yourself, your background, and what you enjoy doing with tamariki..."
              className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
            />
          </div>
        )}

        {profile.role === 'admin' && (
          <>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Phone className="h-3.5 w-3.5 text-moss-400" />
                Admin Contact Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhoneDraft(e.target.value)}
                placeholder="e.g. 04 567 8910"
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <HeartHandshake className="h-3.5 w-3.5 text-moss-400" />
                Admin Bio (Visible to Whānau)
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBioDraft(e.target.value)}
                placeholder="Introduce yourself to whānau and kaimahi..."
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-forest-950/70 p-4">
              <h4 className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-moss-300 uppercase">
                <Building2 className="h-3.5 w-3.5 text-moss-400" />
                Organisation Sites &amp; Addresses
              </h4>
              <div className="space-y-1.5 text-xs text-emerald-200/80 sm:text-sm">
                {venues.map((v) => (
                  <div key={v.id}>
                    <strong className="text-moss-200">{v.name}</strong>
                    {v.address ? ` — ${v.address}` : ''}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-moss-500 px-4 py-2.5 text-xs font-bold text-forest-950 shadow-sm transition hover:bg-moss-400 disabled:opacity-60 sm:text-sm"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving Profile...' : 'Save Profile'}
        </button>
      </form>
    </section>
  )
}
