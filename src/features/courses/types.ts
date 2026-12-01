export interface StudentCourseProgress {
  courseId: string
  courseTitle: string
  completedLessonIds: string[]
  lessonWatchSeconds: Record<string, number>
  totalLessons: number
  watchTimeSeconds: number
  lastActivityAt: string | null
}

export interface StudentActivityDay {
  date: string
  minutesStudied: number
  watchTimeSeconds: number
  lessonsCompleted: number
}

export interface StudentActivityEvent {
  id: string
  action: string
  courseTitle: string
  occurredAt: string
}

export interface StudentActivitySummary {
  studentName: string
  courses: StudentCourseProgress[]
  totalLessonsCompleted: number
  totalWatchTimeSeconds: number
  currentStreakDays: number
  weeklyActivity: StudentActivityDay[]
  recentActivity: StudentActivityEvent[]
  isDemoData?: boolean
}

export interface UpdateLessonProgressInput {
  completed?: boolean
  /** Cumulative playback position, not a per-request delta. */
  watchedSeconds?: number
}
