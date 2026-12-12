import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { EmptyState } from './PageIntro'

/** Loading / error / empty handling shared by the public list pages. */
export function QueryState<T>({ query, isEmpty, empty, children }: {
  query: UseQueryResult<T[]>
  isEmpty?: boolean
  empty: { title: string; text: ReactNode }
  children: (data: T[]) => ReactNode
}) {
  if (query.isPending) return <p className="public-empty" role="status">Loading…</p>
  if (query.isError) {
    return (
      <EmptyState title="Could not load this right now">
        {query.error instanceof Error ? query.error.message : 'Please try again shortly.'}
      </EmptyState>
    )
  }
  if (query.data.length === 0 || isEmpty) return <EmptyState title={empty.title}>{empty.text}</EmptyState>
  return <>{children(query.data)}</>
}
