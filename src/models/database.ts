export type UserRole = 'admin' | 'staff' | 'parent'

export interface Organization {
  id: number
  name: string
}

export interface Venue {
  id: number
  organizationId: number
  name: string
  address: string | null
}

export interface UserProfile {
  id: string
  organizationId: number
  role: UserRole
  name: string
  email: string
  organizations?: Organization
}
