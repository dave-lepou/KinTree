import { useOutletContext } from 'react-router'
import type { UserProfile } from '../models/database'

export interface AppOutletContext {
  profile: UserProfile
}

export function useUserProfile() {
  return useOutletContext<AppOutletContext>()
}
