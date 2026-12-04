import { useState } from 'react'
import { supabase } from '../utils/supabaseClient'

export type AuthMode = 'signin' | 'signup'
export type SignupRoleType = 'whanau' | 'kaimahi' | 'provider'

export interface InitialVenueDraft {
  name: string
  address: string
}

export function useAuthForm() {
  const [expanded, setExpanded] = useState(false)
  const [mode, setMode] = useState<AuthMode>('signin')
  const [signupType, setSignupType] = useState<SignupRoleType>('whanau')

  // Shared credentials & profile fields
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [altContacts, setAltContacts] = useState('')

  // Provider / Multi-Site fields
  const [orgName, setOrgName] = useState('')
  const [region, setRegion] = useState('')
  const [venues, setVenues] = useState<InitialVenueDraft[]>([
    { name: '', address: '' },
  ])

  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
    setError(null)
  }

  function addVenueRow() {
    setVenues((prev) => [...prev, { name: '', address: '' }])
  }

  function updateVenueRow(
    index: number,
    field: keyof InitialVenueDraft,
    value: string,
  ) {
    setVenues((prev) =>
      prev.map((v, idx) => (idx === index ? { ...v, [field]: value } : v)),
    )
  }

  function removeVenueRow(index: number) {
    setVenues((prev) =>
      prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev,
    )
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (signInError) {
      setError(signInError.message)
    }
    setLoading(false)
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (!photoFile) {
      setError('A profile photo is required to complete registration.')
      return
    }

    if (signupType === 'whanau' && (!phone.trim() || !address.trim())) {
      setError(
        'Phone number and home address are required for Whānau registration.',
      )
      return
    }

    const cleanedVenues = venues
      .map((v) => ({ name: v.name.trim(), address: v.address.trim() }))
      .filter((v) => v.name.length > 0)

    if (signupType === 'provider') {
      if (!orgName.trim()) {
        setError('Organisation / Provider name is required.')
        return
      }
      if (!phone.trim()) {
        setError('Primary provider contact phone is required.')
        return
      }
      if (cleanedVenues.length === 0) {
        setError('Please enter at least one childcare site / venue name.')
        return
      }
    }

    setLoading(true)

    // 1. Upload required profile photo first
    const ext = photoFile.name.split('.').pop() || 'jpg'
    const safeEmailSlug = email
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
    const filePath = `signup/${safeEmailSlug}-${Date.now()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('profile-photos')
      .upload(filePath, photoFile, { upsert: true })

    if (uploadError) {
      setError(`Photo upload failed: ${uploadError.message}`)
      setLoading(false)
      return
    }

    const { data: publicUrlData } = supabase.storage
      .from('profile-photos')
      .getPublicUrl(filePath)
    const avatarUrl = publicUrlData.publicUrl

    // 2. Build metadata for handle_new_user() trigger
    const userMetadata =
      signupType === 'provider'
        ? {
            account_type: 'provider',
            full_name: name.trim(),
            avatar_url: avatarUrl,
            phone: phone.trim(),
            org_name: orgName.trim(),
            region: region.trim() || null,
            venues: cleanedVenues,
          }
        : {
            account_type: signupType,
            full_name: name.trim(),
            invite_code: inviteCode.trim().toUpperCase(),
            avatar_url: avatarUrl,
            phone: signupType === 'whanau' ? phone.trim() : null,
            address: signupType === 'whanau' ? address.trim() : null,
            alt_contacts:
              signupType === 'whanau' ? altContacts.trim() || null : null,
          }

    const { error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: userMetadata },
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    const successMessages: Record<SignupRoleType, string> = {
      provider:
        'Provider organisation and sites created! Check your email to confirm if required, then sign in to view your Whānau & Kaimahi invite codes in Admin.',
      kaimahi:
        'Kaimahi account created! Check your email to confirm if required, then sign in.',
      whanau:
        'Whānau account created! Check your email to confirm if required, then sign in.',
    }

    setMessage(successMessages[signupType])
    setMode('signin')
    setInviteCode('')
    setPhotoFile(null)
    setPhotoPreview(null)
    setLoading(false)
  }

  return {
    expanded,
    setExpanded,
    mode,
    setMode,
    signupType,
    setSignupType,
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    inviteCode,
    setInviteCode,
    phone,
    setPhone,
    address,
    setAddress,
    altContacts,
    setAltContacts,
    orgName,
    setOrgName,
    region,
    setRegion,
    venues,
    addVenueRow,
    updateVenueRow,
    removeVenueRow,
    photoPreview,
    handlePhotoChange,
    loading,
    error,
    setError,
    message,
    setMessage,
    handleSignIn,
    handleSignUp,
  }
}
