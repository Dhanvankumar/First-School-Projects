export interface PublicSchool {
  id: string
  name: string
  city: string
  district: string
  state: string
  board: string
  phone: string
  email: string
  theme?: string | null
  tagline?: string | null
  about?: string | null
}

export type NoticeCategory = 'ANNOUNCEMENT' | 'ACADEMIC' | 'EXAMINATION' | 'GENERAL'

export const NOTICE_CATEGORY_LABEL: Record<NoticeCategory, string> = {
  ANNOUNCEMENT: 'Announcement',
  ACADEMIC: 'Academic circular',
  EXAMINATION: 'Examination',
  GENERAL: 'General',
}

export interface Notice {
  id: string
  title: string
  body: string
  category: NoticeCategory
  schoolName: string | null
  publishedAt: string
}

export interface SchoolEvent {
  id: string
  title: string
  description: string
  location: string | null
  startsOn: string
  endsOn: string | null
  schoolName: string | null
}

export interface PartnerEnquiryInput {
  schoolName: string
  principalName: string
  phone: string
  email: string
  city: string
  district: string
  state: string
  studentCount: number
  infrastructure?: string
  message?: string
}

export type EnquiryStatus = 'NEW' | 'APPROVED' | 'REJECTED'

export interface PartnerEnquiry extends PartnerEnquiryInput {
  id: string
  status: EnquiryStatus
  reviewNote: string | null
  reviewedBy: string | null
  reviewedAt: string | null
  createdAt: string
}
