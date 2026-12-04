import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabaseClient'
import type { UserProfile, Venue } from '../models/database'

export interface FreshProfileDetails {
  name: string
  phone: string
  address: string
  altContacts: string
  bio: string
  avatarUrl: string | null
}

export interface SaveProfileInput {
  name: string
  phone: string
  address: string
  altContacts: string
  bio: string
  avatarUrl: string | null
  selectedFile: File | null
}

export function useProfilePageData(profile: UserProfile) {
  const [freshProfile, setFreshProfile] = useState<FreshProfileDetails | null>(
    null,
  )
  const [venues, setVenues] = useState<Venue[]>([])
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([])

  useEffect(() => {
    let cancelled = false

    async function loadExtraProfileContext() {
      const { data: freshRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profile.id)
        .single()

      if (cancelled) return

      if (freshRow) {
        setFreshProfile({
          name: freshRow.name || profile.name,
          phone: freshRow.phone || '',
          address: freshRow.address || '',
          altContacts: freshRow.alt_contacts || '',
          bio: freshRow.bio || '',
          avatarUrl: freshRow.avatar_url || null,
        })
      }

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

  async function saveProfile(
    input: SaveProfileInput,
  ): Promise<{ ok: boolean; error?: string; avatarUrl?: string | null }> {
    let finalAvatarUrl = input.avatarUrl

    if (input.selectedFile) {
      const ext = input.selectedFile.name.split('.').pop() || 'jpg'
      const filePath = `profiles/${profile.id}-${Date.now()}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, input.selectedFile, { upsert: true })

      if (uploadErr) {
        return { ok: false, error: `Photo upload failed: ${uploadErr.message}` }
      }

      const { data: publicData } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(filePath)

      finalAvatarUrl = publicData.publicUrl
    }

    const updatePayload: Record<string, string | null> = {
      name: input.name.trim(),
      avatar_url: finalAvatarUrl,
    }

    if (profile.role === 'parent') {
      updatePayload.phone = input.phone.trim()
      updatePayload.address = input.address.trim()
      updatePayload.alt_contacts = input.altContacts.trim() || null
    } else if (profile.role === 'staff') {
      updatePayload.bio = input.bio.trim() || null
      updatePayload.phone = null
    } else if (profile.role === 'admin') {
      updatePayload.bio = input.bio.trim() || null
      updatePayload.phone = input.phone.trim() || null
    }

    const { error: updateErr } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', profile.id)

    if (updateErr) {
      return {
        ok: false,
        error: `Could not save profile: ${updateErr.message}`,
      }
    }

    setFreshProfile((prev) => ({
      name: input.name.trim(),
      phone:
        profile.role === 'staff' ? '' : input.phone.trim() || prev?.phone || '',
      address: input.address.trim(),
      altContacts: input.altContacts.trim(),
      bio: input.bio.trim(),
      avatarUrl: finalAvatarUrl,
    }))

    return { ok: true, avatarUrl: finalAvatarUrl }
  }

  return {
    freshProfile,
    venues,
    teamMembers,
    saveProfile,
  }
}
