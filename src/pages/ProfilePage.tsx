import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useUserProfile } from '../hooks/useUserProfile'
import { useProfilePageData } from '../hooks/useProfilePageData'
import ProfileFormCard from '../components/profile/ProfileFormCard'
import KaimahiDirectoryCard from '../components/profile/KaimahiDirectoryCard'

export default function ProfilePage() {
  const { profile } = useUserProfile()
  const { freshProfile, venues, teamMembers, saveProfile } =
    useProfilePageData(profile)

  const [photoOverride, setPhotoOverride] = useState<{
    hasAvatar: boolean
    hasFile: boolean
  } | null>(null)

  const effectiveAvatarUrl =
    freshProfile !== null ? freshProfile.avatarUrl : profile.avatarUrl || null

  const showMissingPhotoBanner = photoOverride
    ? !photoOverride.hasAvatar && !photoOverride.hasFile
    : !effectiveAvatarUrl

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {showMissingPhotoBanner && (
        <div className="flex items-center gap-3 rounded-2xl border-2 border-amber-400/50 bg-amber-950/75 p-4 text-left text-xs font-semibold text-amber-200 sm:text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <strong>Identifiable Photo Required:</strong> For tamariki safety,
            every whānau, kaimahi, and admin profile must include a clear photo.
            Please upload yours below.
          </div>
        </div>
      )}

      <ProfileFormCard
        profile={profile}
        freshProfile={freshProfile}
        venues={venues}
        onSaveProfile={saveProfile}
        onPhotoStateChange={(hasAvatar, hasFile) =>
          setPhotoOverride({ hasAvatar, hasFile })
        }
      />

      {profile.role === 'parent' && (
        <KaimahiDirectoryCard
          organisationName={profile.organizations?.name}
          teamMembers={teamMembers}
          venues={venues}
        />
      )}
    </div>
  )
}
