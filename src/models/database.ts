export type UserRole = 'admin' | 'staff' | 'parent'

export interface Organization {
  id: number
  name: string
}

export interface UserProfile {
  id: string
  organization_id: number
  role: UserRole
  name: string
  email: string
  organizations?: Organization // Joined data from the organizations table
}
