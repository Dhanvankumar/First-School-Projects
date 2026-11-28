/** Spring Data `Page<T>` serialised by the backend (or its `PagedModel` equivalent). */
export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  /** zero-based page index */
  number: number
  size: number
}

export interface PageQuery {
  page: number
  size: number
  /** Spring sort syntax, e.g. `name,asc` */
  sort?: string
}

/** RFC 9457 Problem Details — Spring Boot 3 `ProblemDetail`. */
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  /** field → messages, added by the backend's validation handler */
  errors?: Record<string, string[]>
  traceId?: string
}

export interface DateRange {
  /** ISO date, inclusive */
  from: string
  /** ISO date, inclusive */
  to: string
}
