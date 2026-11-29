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

export type AttendanceStatus = 'present' | 'absent' | 'picked-up'

export interface Child {
  id: number
  parentId: string
  venueId: number
  name: string
  imageUrl: string | null
  medicalNotes: string | null
  dietaryRequirements: string | null
}

export interface AttendanceRecord {
  id: number
  childId: number
  date: string
  status: AttendanceStatus
  checkedInBy: string | null
}

export type PostType = 'kidz-zone' | 'private-feed'

export interface Post {
  id: number
  authorId: string
  venueId: number
  type: PostType
  targetFamilyId: string | null
  title: string
  content: string
  imageUrl: string | null
  createdAt: string
  authorName?: string
}

export interface PostReaction {
  id: number
  postId: number
  userId: string
  createdAt: string
}

export interface PostComment {
  id: number
  postId: number
  authorId: string
  content: string
  createdAt: string
  authorName?: string
}

export interface Organization {
  id: number
  name: string
  inviteCode?: string | null
}

export type ChildStatus = 'active' | 'pending'

export interface Child {
  id: number
  parentId: string
  venueId: number
  name: string
  imageUrl: string | null
  medicalNotes: string | null
  dietaryRequirements: string | null
  status?: ChildStatus
}
