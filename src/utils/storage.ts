import { supabase } from './supabaseClient'

export async function uploadPhotoToStorage(
  file: File,
  folder: 'children' | 'pickups',
  slug: string,
  onError: (msg: string) => void,
): Promise<string | null> {
  const ext = file.name.split('.').pop() || 'jpg'
  const safeSlug = slug.toLowerCase().replace(/[^a-z0-9]/g, '_')
  const filePath = `${folder}/${safeSlug}-${Date.now()}.${ext}`

  const { error: uploadErr } = await supabase.storage
    .from('profile-photos')
    .upload(filePath, file, { upsert: true })

  if (uploadErr) {
    onError(`Photo upload failed: ${uploadErr.message}`)
    return null
  }

  const { data: publicData } = supabase.storage
    .from('profile-photos')
    .getPublicUrl(filePath)

  return publicData.publicUrl
}
