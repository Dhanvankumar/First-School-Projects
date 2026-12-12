import { apiClient, authClient } from '@/services/http/apiClient'
import { toApiError } from '@/services/http/apiError'
import type {
  EnquiryStatus,
  Notice,
  NoticeCategory,
  PartnerEnquiry,
  PartnerEnquiryInput,
  PublicSchool,
  SchoolEvent,
} from '../types'

/**
 * Public reads and the enquiry form use the bare client: no bearer token, and a visitor's
 * 401 must never trigger a session refresh. Admin calls use the authenticated client.
 *
 *  GET   /public/schools · /public/notices?category · /public/events
 *  POST  /public/partner-enquiries
 *  GET   /partner-enquiries?status · PATCH /partner-enquiries/{id}      (partner:review)
 *  POST  /notices · /events, DELETE /notices/{id} · /events/{id}        (notification:write)
 */
const get = <T>(url: string, params?: object) =>
  authClient.get<T>(url, { params }).then((r) => r.data, (e) => Promise.reject(toApiError(e)))

export const publicApi = {
  schools: () => get<PublicSchool[]>('/public/schools'),
  notices: (category?: NoticeCategory) => get<Notice[]>('/public/notices', category ? { category } : undefined),
  events: () => get<SchoolEvent[]>('/public/events'),
  submitEnquiry: (input: PartnerEnquiryInput) =>
    authClient.post<void>('/public/partner-enquiries', input).then(
      () => undefined,
      (e) => Promise.reject(toApiError(e)),
    ),
}

export interface NoticeInput {
  title: string
  body: string
  category: NoticeCategory
  schoolId?: string
}

export interface EventInput {
  title: string
  description: string
  location?: string
  startsOn: string
  endsOn?: string
  schoolId?: string
}

export const adminContentApi = {
  enquiries: (status?: EnquiryStatus) =>
    apiClient.get<PartnerEnquiry[]>('/partner-enquiries', { params: status ? { status } : undefined }).then((r) => r.data),
  review: (id: string, status: Exclude<EnquiryStatus, 'NEW'>, note?: string) =>
    apiClient.patch<void>(`/partner-enquiries/${id}`, { status, note }).then(() => undefined),
  createNotice: (input: NoticeInput) => apiClient.post<void>('/notices', input).then(() => undefined),
  deleteNotice: (id: string) => apiClient.delete<void>(`/notices/${id}`).then(() => undefined),
  createEvent: (input: EventInput) => apiClient.post<void>('/events', input).then(() => undefined),
  deleteEvent: (id: string) => apiClient.delete<void>(`/events/${id}`).then(() => undefined),
}
