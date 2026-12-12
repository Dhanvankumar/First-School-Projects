export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  SCHOOL_ADMIN: 'SCHOOL_ADMIN',
  TEACHER: 'TEACHER',
  STUDENT: 'STUDENT',
  PARENT: 'PARENT',
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  SCHOOL_ADMIN: 'School Admin',
  TEACHER: 'Teacher',
  STUDENT: 'Student',
  PARENT: 'Parent',
}

/** Landing route for each role after login. */
export const ROLE_HOME: Record<Role, string> = {
  SUPER_ADMIN: '/super-admin',
  SCHOOL_ADMIN: '/school-admin',
  TEACHER: '/teacher',
  STUDENT: '/student',
  PARENT: '/parent',
}

/**
 * Fine-grained permissions issued by the backend in the user's session.
 * The UI only hides or shows controls with these — Spring Security enforces them.
 */
export const PERMISSIONS = [
  'platform:analytics:read',
  'school:read',
  'school:create',
  'school:status:update',
  'class:read',
  'class:write',
  'student:read',
  'student:write',
  'teacher:read',
  'teacher:write',
  'course:read',
  'course:write',
  'attendance:read',
  'attendance:write',
  'assignment:read',
  'assignment:write',
  'exam:read',
  'exam:write',
  'finance:read',
  'notification:write',
  'content:read',
  'content:write',
  'report:read',
  'audit:read',
  'settings:write',
  'partner:review',
] as const

export type Permission = (typeof PERMISSIONS)[number]
