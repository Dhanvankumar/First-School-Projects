import { apiClient } from '@/services/http/apiClient'

export interface ContentItem {
  id: string
  kind: 'PDF' | 'VIDEO'
  title: string
  classId: string | null
  classLabel: string | null
  subjectId: string | null
  subjectName: string | null
  chapter: string | null
  fileName: string | null
  sizeBytes: number | null
  videoUrl: string | null
  createdAt: string
  published: boolean
}

export interface Placement { title: string; classId: string | null; subjectId: string | null; chapter: string; published?: boolean }

const scope = (schoolId?: string) => (schoolId ? { params: { schoolId } } : undefined)

export const contentApi = {
  list: (schoolId?: string) => apiClient.get<ContentItem[]>('/content', scope(schoolId)).then((r) => r.data),

  uploadPdf: (file: File, p: Placement, schoolId?: string) => {
    const form = new FormData()
    form.append('file', file)
    form.append('title', p.title)
    if (p.classId) form.append('classId', p.classId)
    if (p.subjectId) form.append('subjectId', p.subjectId)
    if (p.chapter) form.append('chapter', p.chapter)
    if (schoolId) form.append('schoolId', schoolId)
    return apiClient.post<ContentItem>('/content', form).then((r) => r.data)
  },

  addVideo: (url: string, p: Placement, schoolId?: string) =>
    apiClient.post<ContentItem>('/content/video', { url, ...p }, scope(schoolId)).then((r) => r.data),

  update: (id: string, p: Placement) => apiClient.patch<ContentItem>(`/content/${id}`, p).then((r) => r.data),
  remove: (id: string) => apiClient.delete<void>(`/content/${id}`).then(() => undefined),

  /** Opens the PDF in a new tab. Fetched with the bearer token, so it is never a public link. */
  async openFile(id: string) {
    const { data } = await apiClient.get<Blob>(`/content/${id}/file`, { responseType: 'blob' })
    const url = URL.createObjectURL(data)
    window.open(url, '_blank', 'noopener')
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  },
}
