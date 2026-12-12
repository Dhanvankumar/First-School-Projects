import { apiClient } from '@/services/http/apiClient'

export interface ClassItem { id: string; name: string; section: string; label: string; studentCount: number }
export interface Subject { id: string; name: string }
export interface ClassSubject { subjectId: string; subjectName: string; teacherId: string | null; teacherName: string | null }
export interface TimetableEntry { id: string; weekday: number; period: number; startsAt: string; endsAt: string; subjectId: string; subjectName: string; teacherName: string | null }
export interface AttendanceRow { studentId: string; studentName: string; status: string | null }
export interface AssignmentItem { id: string; classId: string; className: string; subjectName: string | null; kind: 'ASSIGNMENT' | 'HOMEWORK'; title: string; description: string | null; dueOn: string; createdByName: string }
export interface ExamItem { id: string; classId: string; className: string; subjectName: string | null; name: string; examDate: string; maxMarks: number }
export interface ResultRow { studentId: string; studentName: string; marks: number | null }
export interface Person { id: string; fullName: string; email: string; role: string; schoolId: string; schoolName: string; classId: string | null; className: string | null; phone: string | null; enabled: boolean; createdAt: string; children: string[] }
export interface Child { id: string; fullName: string; className: string | null }
export interface Overview {
  student: { id: string; name: string; classId: string | null; className: string | null; schoolName: string }
  subjects: { subjectName: string; teacherName: string | null }[]
  timetable: TimetableEntry[]
  assignments: AssignmentItem[]
  attendance: { present: number; absent: number; late: number; total: number; percentage: number; recent: { date: string; status: string }[] }
  results: { examName: string; subjectName: string | null; examDate: string; marks: number; maxMarks: number }[]
  upcomingExams: ExamItem[]
}
export interface TeachingClass { id: string; label: string; subjects: string[] }

const get = <T,>(url: string, params?: Record<string, unknown>) => apiClient.get<T>(url, { params }).then((r) => r.data)

export const ops = {
  classes: (schoolId?: string) => get<ClassItem[]>('/academics/classes', { schoolId }),
  subjects: (schoolId?: string) => get<Subject[]>('/academics/subjects', { schoolId }),
  createSubject: (name: string, schoolId?: string) => apiClient.post<Subject>('/academics/subjects', { name, schoolId }).then((r) => r.data),
  classSubjects: (classId: string) => get<ClassSubject[]>(`/academics/classes/${classId}/subjects`),
  assignSubject: (classId: string, subjectId: string, teacherId: string | null) => apiClient.put(`/academics/classes/${classId}/subjects`, { subjectId, teacherId }),
  unassignSubject: (classId: string, subjectId: string) => apiClient.delete(`/academics/classes/${classId}/subjects/${subjectId}`),
  timetable: (classId: string) => get<TimetableEntry[]>(`/academics/classes/${classId}/timetable`),
  setPeriod: (classId: string, body: Record<string, unknown>) => apiClient.post(`/academics/classes/${classId}/timetable`, body),
  removePeriod: (classId: string, id: string) => apiClient.delete(`/academics/classes/${classId}/timetable/${id}`),
  attendance: (classId: string, date: string) => get<AttendanceRow[]>(`/academics/classes/${classId}/attendance`, { date }),
  markAttendance: (classId: string, date: string, records: { studentId: string; status: string }[]) => apiClient.put(`/academics/classes/${classId}/attendance`, { date, records }),
  assignments: (classId: string) => get<AssignmentItem[]>('/academics/assignments', { classId }),
  createAssignment: (body: Record<string, unknown>) => apiClient.post('/academics/assignments', body),
  deleteAssignment: (id: string) => apiClient.delete(`/academics/assignments/${id}`),
  exams: (classId: string) => get<ExamItem[]>('/academics/exams', { classId }),
  createExam: (body: Record<string, unknown>) => apiClient.post('/academics/exams', body),
  results: (examId: string) => get<ResultRow[]>(`/academics/exams/${examId}/results`),
  saveResults: (examId: string, results: { studentId: string; marks: number | null }[]) => apiClient.put(`/academics/exams/${examId}/results`, { results }),
  people: (role: string, schoolId?: string) => get<Person[]>('/people', { role, schoolId }),
  createPerson: (body: Record<string, unknown>) => apiClient.post<{ id: string }>('/people', body).then((r) => r.data),
  linkChild: (parentId: string, studentId: string) => apiClient.post(`/people/${parentId}/children`, { studentId }),
  updatePerson: (id: string, body: Record<string, unknown>) => apiClient.patch(`/people/${id}`, body),
  children: () => get<Child[]>('/me/children'),
  overview: (studentId?: string) => get<Overview>('/me/overview', { studentId }),
  teaching: () => get<TeachingClass[]>('/me/teaching'),
}
