export interface SchoolClass {
  id: string
  schoolId: string
  name: string
  section: string
  studentCount: number
  createdAt: string
}

export interface CreateSchoolClassInput {
  name: string
  section: string
}
