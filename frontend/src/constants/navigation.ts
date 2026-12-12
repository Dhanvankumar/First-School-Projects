import {
  Activity,
  BarChart3,
  BookOpen,
  Building2,
  CalendarCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  IndianRupee,
  LayoutDashboard,
  Library,
  Bell,
  Inbox,
  NotebookPen,
  ScrollText,
  Settings,
  ShieldCheck,
  Trophy,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Permission, Role } from './roles'

export interface NavItem {
  label: string
  /** absolute path */
  to: string
  icon: LucideIcon
  /** Development phase that delivers this module (see docs/ARCHITECTURE.md §11). */
  phase: number
  /** Hide the item unless the session carries this permission. */
  permission?: Permission
  /** Extra words the command palette matches on. */
  keywords?: string[]
}

export interface NavSection {
  title: string
  items: NavItem[]
}

/**
 * Single source of truth for role-based navigation. The sidebar, command palette,
 * breadcrumbs and the router's not-yet-built module pages all read from here.
 */
export const NAVIGATION: Record<Role, NavSection[]> = {
  SUPER_ADMIN: [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', to: '/super-admin', icon: LayoutDashboard, phase: 4, permission: 'platform:analytics:read' },
        { label: 'Analytics', to: '/super-admin/analytics', icon: BarChart3, phase: 8, permission: 'platform:analytics:read' },
      ],
    },
    {
      title: 'Network',
      items: [
        { label: 'Schools', to: '/super-admin/schools', icon: Building2, phase: 5, permission: 'school:read', keywords: ['mini school', 'branch', 'suspend', 'activate'] },
        { label: 'Students', to: '/super-admin/students', icon: GraduationCap, phase: 6, permission: 'student:read' },
        { label: 'Teachers', to: '/super-admin/teachers', icon: Users, phase: 6, permission: 'teacher:read' },
        { label: 'Parents', to: '/super-admin/parents', icon: Users, phase: 2, permission: 'student:read' },
        { label: 'School admins', to: '/super-admin/admins', icon: ShieldCheck, phase: 2, permission: 'school:create', keywords: ['administrator'] },
        { label: 'Partner enquiries', to: '/super-admin/partner-enquiries', icon: Inbox, phase: 5, permission: 'partner:review', keywords: ['partner', 'join', 'school request'] },
      ],
    },
    {
      title: 'Learning',
      items: [
        { label: 'Courses', to: '/super-admin/courses', icon: BookOpen, phase: 7, permission: 'course:read' },
      ],
    },
    {
      title: 'School management',
      items: [
        { label: 'Classes', to: '/super-admin/classes', icon: Building2, phase: 6, permission: 'class:read', keywords: ['sections', 'school'] },
        { label: 'Subjects', to: '/super-admin/subjects', icon: BookOpen, phase: 2, permission: 'class:read' },
        { label: 'Timetable', to: '/super-admin/timetable', icon: CalendarCheck, phase: 2, permission: 'class:read' },
        { label: 'Assignments', to: '/super-admin/assignments', icon: NotebookPen, phase: 2, permission: 'assignment:read' },
        { label: 'Examinations', to: '/super-admin/examinations', icon: ClipboardList, phase: 2, permission: 'exam:read' },
      ],
    },
    {
      title: 'Monitoring',
      items: [
        { label: 'Activity', to: '/super-admin/activity', icon: Activity, phase: 8 },
        { label: 'Attendance', to: '/super-admin/attendance', icon: CalendarCheck, phase: 8, permission: 'attendance:read' },
        { label: 'Audit log', to: '/super-admin/audit-log', icon: ShieldCheck, phase: 8, permission: 'audit:read' },
      ],
    },
    {
      title: 'Operations',
      items: [
        { label: 'Finance', to: '/super-admin/finance', icon: IndianRupee, phase: 9, permission: 'finance:read', keywords: ['fees', 'payments'] },
        { label: 'Website content', to: '/super-admin/content', icon: Bell, phase: 2, permission: 'notification:write', keywords: ['cms', 'page', 'website'] },
        { label: 'Content library', to: '/super-admin/library', icon: Library, phase: 2, permission: 'content:read', keywords: ['pdf', 'video', 'notes', 'upload', 'files'] },
        { label: 'Notices & events', to: '/super-admin/notifications', icon: Bell, phase: 9, permission: 'notification:write', keywords: ['announcement', 'notice', 'event'] },
        { label: 'Reports', to: '/super-admin/reports', icon: FileText, phase: 9, permission: 'report:read' },
        { label: 'Settings', to: '/super-admin/settings', icon: Settings, phase: 9, permission: 'settings:write' },
      ],
    },
  ],
  SCHOOL_ADMIN: [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', to: '/school-admin', icon: LayoutDashboard, phase: 4 },
        { label: 'My school', to: '/school-admin/school', icon: Building2, phase: 2, keywords: ['profile', 'theme', 'manage', 'school'] },
        { label: 'Website content', to: '/school-admin/content', icon: Bell, phase: 2, permission: 'notification:write', keywords: ['cms', 'page', 'notice', 'event', 'website'] },
        { label: 'Content library', to: '/school-admin/library', icon: Library, phase: 2, permission: 'content:read', keywords: ['pdf', 'video', 'notes', 'upload', 'files'] },
      ],
    },
    {
      title: 'People',
      items: [
        { label: 'Students', to: '/school-admin/students', icon: GraduationCap, phase: 6, permission: 'student:read' },
        { label: 'Teachers', to: '/school-admin/teachers', icon: Users, phase: 6, permission: 'teacher:read' },
        { label: 'Parents', to: '/school-admin/parents', icon: Users, phase: 2, permission: 'student:read' },
        { label: 'Classes & sections', to: '/school-admin/classes', icon: Building2, phase: 6, permission: 'class:read' },
      ],
    },
    {
      title: 'Academics',
      items: [
        { label: 'Subjects', to: '/school-admin/subjects', icon: BookOpen, phase: 2, permission: 'class:read' },
        { label: 'Timetable', to: '/school-admin/timetable', icon: CalendarCheck, phase: 2, permission: 'class:read' },
        { label: 'Attendance', to: '/school-admin/attendance', icon: CalendarCheck, phase: 8, permission: 'attendance:read' },
        { label: 'Course access', to: '/school-admin/courses', icon: BookOpen, phase: 7, permission: 'course:read' },
        { label: 'Assignments', to: '/school-admin/assignments', icon: NotebookPen, phase: 7, permission: 'assignment:read' },
        { label: 'Examinations', to: '/school-admin/examinations', icon: ClipboardList, phase: 7, permission: 'exam:read' },
      ],
    },
    {
      title: 'Insights',
      items: [
        { label: 'Analytics', to: '/school-admin/analytics', icon: BarChart3, phase: 8 },
        { label: 'Notifications', to: '/school-admin/notifications', icon: Bell, phase: 9 },
        { label: 'Reports', to: '/school-admin/reports', icon: FileText, phase: 9, permission: 'report:read' },
      ],
    },
  ],
  TEACHER: [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', to: '/teacher', icon: LayoutDashboard, phase: 4 },
      ],
    },
    {
      title: 'Teaching',
      items: [
        { label: 'My classes', to: '/teacher/classes', icon: Building2, phase: 6 },
        { label: 'Students', to: '/teacher/students', icon: GraduationCap, phase: 6 },
        { label: 'Timetable', to: '/teacher/timetable', icon: CalendarCheck, phase: 2 },
        { label: 'Attendance', to: '/teacher/attendance', icon: CalendarCheck, phase: 8, permission: 'attendance:write' },
        { label: 'Content library', to: '/teacher/library', icon: Library, phase: 2, permission: 'content:read', keywords: ['pdf', 'video', 'notes', 'upload', 'files'] },
        { label: 'Assignments', to: '/teacher/assignments', icon: NotebookPen, phase: 7 },
        { label: 'Examinations', to: '/teacher/examinations', icon: ClipboardList, phase: 7 },
        { label: 'Performance', to: '/teacher/performance', icon: BarChart3, phase: 8 },
      ],
    },
    {
      title: 'Inbox',
      items: [{ label: 'Notifications', to: '/teacher/notifications', icon: Bell, phase: 9 }],
    },
  ],
  STUDENT: [
    {
      title: 'Learn',
      items: [
        { label: 'Dashboard', to: '/student', icon: LayoutDashboard, phase: 4 },
        { label: 'My courses', to: '/student/courses', icon: BookOpen, phase: 7, keywords: ['video', 'pdf', 'notes'] },
        { label: 'Timetable', to: '/student/timetable', icon: CalendarCheck, phase: 2 },
        { label: 'Study material', to: '/student/library', icon: Library, phase: 2, permission: 'content:read', keywords: ['pdf', 'video', 'notes', 'files'] },
        { label: 'Assignments', to: '/student/assignments', icon: NotebookPen, phase: 7 },
        { label: 'Examinations', to: '/student/examinations', icon: ClipboardList, phase: 7 },
      ],
    },
    {
      title: 'My record',
      items: [
        { label: 'Attendance', to: '/student/attendance', icon: CalendarCheck, phase: 8 },
        { label: 'Progress', to: '/student/progress', icon: BarChart3, phase: 8 },
        { label: 'Results', to: '/student/results', icon: Trophy, phase: 8 },
        { label: 'Announcements', to: '/student/announcements', icon: Bell, phase: 9 },
      ],
    },
  ],
  PARENT: [
    {
      title: 'My child',
      items: [
        { label: 'Dashboard', to: '/parent', icon: LayoutDashboard, phase: 4 },
        { label: 'Timetable', to: '/parent/timetable', icon: CalendarCheck, phase: 2 },
        { label: 'Study material', to: '/parent/library', icon: Library, phase: 2, permission: 'content:read', keywords: ['pdf', 'video', 'notes', 'files'] },
        { label: 'Homework', to: '/parent/assignments', icon: NotebookPen, phase: 2 },
        { label: 'Attendance', to: '/parent/attendance', icon: CalendarCheck, phase: 8 },
        { label: 'Progress', to: '/parent/progress', icon: BarChart3, phase: 8 },
        { label: 'Results', to: '/parent/results', icon: Trophy, phase: 8 },
        { label: 'Announcements', to: '/parent/announcements', icon: ScrollText, phase: 9 },
      ],
    },
    {
      title: 'Account',
      items: [{ label: 'Profile', to: '/parent/profile', icon: UserRound, phase: 9 }],
    },
  ],
}

export function visibleNavigation(role: Role, permissions: readonly Permission[]): NavSection[] {
  return NAVIGATION[role]
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.permission || permissions.includes(item.permission)),
    }))
    .filter((section) => section.items.length > 0)
}
