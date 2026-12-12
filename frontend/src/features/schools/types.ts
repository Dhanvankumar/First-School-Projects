export type SchoolStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING'

export interface School {
  id: string
  code: string
  name: string
  city: string
  district: string
  state: string
  board: string
  adminName: string | null
  adminEmail: string | null
  phone: string
  studentCount: number
  teacherCount: number
  status: SchoolStatus
  createdAt: string
  theme?: string | null
  tagline?: string | null
  about?: string | null
}

export interface SchoolListQuery {
  page: number
  size: number
  sort?: string
  q?: string
  status?: SchoolStatus
}

export interface UpdateSchoolStatusInput {
  ids: string[]
  status: Extract<SchoolStatus, 'ACTIVE' | 'SUSPENDED'>
  reason?: string
}
