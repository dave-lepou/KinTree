import { useEffect, useState } from 'react'
import {
  Camera,
  UserCheck,
  Phone,
  Mail,
  MapPin,
  Users,
  Save,
  Building2,
  HeartHandshake,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react'
import { useUserProfile } from '../hooks/useUserProfile'
import { supabase } from '../utils/supabaseClient'
import type { UserProfile, Venue } from '../models/database'

export default function ProfilePage() {
  const { profile } = useUserProfile()

  const [name, setName] = useState(profile.name)
  const [phone, setPhone] = useState(profile.phone || '')
  const [address, setAddress] = useState(profile.address || '')
  const [altContacts, setAltContacts] = useState(profile.altContacts || '')
  const [bio, setBio] = useState(profile.bio || '')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    profile.avatarUrl || null,
  )

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    profile.avatarUrl || null,
  )

  const [venues, setVenues] = useState<Venue[]>([])
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadExtraProfileContext() {
      // Load latest profile columns directly in case App state predates an update
      const { data: freshProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profile.id)
        .single()

      if (cancelled) return

      if (freshProfile) {
        setName(freshProfile.name || profile.name)
        setPhone(freshProfile.phone || '')
        setAddress(freshProfile.address || '')
        setAltContacts(freshProfile.alt_contacts || '')
        setBio(freshProfile.bio || '')
        setAvatarUrl(freshProfile.avatar_url || null)
        if (!selectedFile) {
          setPreviewUrl(freshProfile.avatar_url || null)
        }
      }

      // Load org venues (for Admin site overview & Parent team directory)
      const { data: venueData } = await supabase
        .from('venues')
        .select('id, organization_id, name, address')
        .eq('organization_id', profile.organizationId)
        .order('name')

      if (!cancelled && venueData) {
        setVenues(
          venueData.map((v) => ({
            id: v.id,
            organizationId: v.organization_id,
            name: v.name,
            address: v.address,
          })),
        )
      }

      // Load Kaimahi & Admin directory so Whānau can view bios & photos
      const { data: staffData } = await supabase
        .from('profiles')
        .select(
          'id, organization_id, role, name, email, avatar_url, phone, bio',
        )
        .eq('organization_id', profile.organizationId)
        .in('role', ['staff', 'admin'])
        .order('name')

      if (!cancelled && staffData) {
        setTeamMembers(
          staffData.map((m) => ({
            id: m.id,
            organizationId: m.organization_id,
            role: m.role,
            name: m.name,
            email: m.email,
            avatarUrl: m.avatar_url,
            phone: m.phone,
            bio: m.bio,
          })),
        )
      }
    }

    void loadExtraProfileContext()

    return () => {
      cancelled = true
    }
  }, [profile.id, profile.name, profile.organizationId])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setError(null)
  }

  async function handleSaveProfile(e: React.FormEvent) {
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
    let finalAvatarUrl = avatarUrl

    if (selectedFile) {
      const ext = selectedFile.name.split('.').pop() || 'jpg'
      const filePath = `profiles/${profile.id}-${Date.now()}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, selectedFile, { upsert: true })

      if (uploadErr) {
        setError(`Photo upload failed: ${uploadErr.message}`)
        setSaving(false)
        return
      }

      const { data: publicData } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(filePath)

      finalAvatarUrl = publicData.publicUrl
    }

    const updatePayload: Record<string, string | null> = {
      name: name.trim(),
      avatar_url: finalAvatarUrl,
    }

    if (profile.role === 'parent') {
      updatePayload.phone = phone.trim()
      updatePayload.address = address.trim()
      updatePayload.alt_contacts = altContacts.trim() || null
    } else if (profile.role === 'staff') {
      updatePayload.bio = bio.trim() || null
      updatePayload.phone = null
    } else if (profile.role === 'admin') {
      updatePayload.bio = bio.trim() || null
      updatePayload.phone = phone.trim() || null
    }

    const { error: updateErr } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', profile.id)

    if (updateErr) {
      setError(`Could not save profile: ${updateErr.message}`)
    } else {
      setAvatarUrl(finalAvatarUrl)
      setSelectedFile(null)
      setSuccessMsg('Profile saved! Your photo and details are up to date.')
    }

    setSaving(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* Missing Photo Safety Banner */}
      {!avatarUrl && !selectedFile && (
        <div className="flex items-center gap-3 rounded-2xl border-2 border-amber-400/50 bg-amber-950/75 p-4 text-left text-xs font-semibold text-amber-200 sm:text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <strong>Identifiable Photo Required:</strong> For tamariki safety,
            every whānau, kaimahi, and admin profile must include a clear photo.
            Please upload yours below.
          </div>
        </div>
      )}

      {/* Main Profile Form */}
      <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-6 text-left shadow-lg">
        <div className="mb-5 flex flex-col items-center gap-4 border-b border-emerald-500/20 pb-5 sm:flex-row">
          <div className="relative">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={name}
                className="h-24 w-24 rounded-full border-2 border-moss-400 object-cover shadow-md"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-amber-400/60 bg-forest-950 text-amber-300">
                <Camera className="h-8 w-8" />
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

        <form onSubmit={handleSaveProfile} className="space-y-4">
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
                onChange={(e) => setName(e.target.value)}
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

          {/* PARENT-SPECIFIC FIELDS */}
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
                    onChange={(e) => setPhone(e.target.value)}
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
                    onChange={(e) => setAddress(e.target.value)}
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
                  onChange={(e) => setAltContacts(e.target.value)}
                  placeholder="e.g. Grandad Wiremu: 027 555 8899 • Aunty Aroha: 022 444 1122"
                  className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
                />
              </div>
            </>
          )}

          {/* STAFF-SPECIFIC FIELDS (Name, Photo, Bio ONLY — No Phone Numbers) */}
          {profile.role === 'staff' && (
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <HeartHandshake className="h-3.5 w-3.5 text-moss-400" />
                Kaimahi Bio (Visible to Whānau)
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share a little about yourself, your background, and what you enjoy doing with tamariki..."
                className="w-full rounded-xl border border-emerald-500/30 bg-forest-950/85 px-3.5 py-2 text-sm text-moss-200 placeholder-emerald-400/40 focus:border-moss-400 focus:outline-none"
              />
            </div>
          )}

          {/* ADMIN-SPECIFIC FIELDS (Bio + Phone + Email + Sites & Addresses) */}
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
                  onChange={(e) => setPhone(e.target.value)}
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
                  onChange={(e) => setBio(e.target.value)}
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

      {/* MEET OUR KAIMAHI & ADMIN TEAM (Visible to Parents so they know who cares for their tamariki) */}
      {profile.role === 'parent' && teamMembers.length > 0 && (
        <section className="rounded-2xl border border-emerald-500/25 bg-forest-800/90 p-6 text-left shadow-lg">
          <h3 className="mb-1 inline-flex items-center gap-2 text-lg font-bold text-moss-300">
            <ShieldCheck className="h-5 w-5 text-moss-400" />
            Meet Our Kaimahi &amp; Leadership Team
          </h3>
          <p className="mb-4 text-xs text-emerald-200/75 sm:text-sm">
            Get to know the kaimahi and administrators looking after your
            tamariki at {profile.organizations?.name}.
          </p>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {teamMembers.map((member) => (
              <div
                key={member.id}
                className="flex flex-col gap-3 rounded-xl border border-emerald-500/20 bg-forest-950/75 p-4"
              >
                <div className="flex items-center gap-3">
                  {member.avatarUrl ? (
                    <img
                      src={member.avatarUrl}
                      alt={member.name}
                      className="h-14 w-14 shrink-0 rounded-full border-2 border-moss-400/60 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-forest-900 text-sm font-bold text-moss-300">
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

                {/* Only Admins expose contact email/phone */}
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
      )}
    </div>
  )
}
