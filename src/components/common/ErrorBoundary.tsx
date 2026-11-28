import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorState } from './States'

interface Props {
  children: ReactNode
  /** Changing this value resets the boundary (e.g. pass the route pathname). */
  resetKey?: unknown
  fallback?: (error: unknown, reset: () => void) => ReactNode
}

interface State {
  error: unknown
  resetKey: unknown
}

/** Isolates a widget so one failing card does not blank the whole page. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, resetKey: this.props.resetKey }

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey }
    return null
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    // Hook point for an error-reporting service (Sentry etc.).
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  reset = () => this.setState({ error: null })

  override render() {
    if (this.state.error) {
      return this.props.fallback ? (
        this.props.fallback(this.state.error, this.reset)
      ) : (
        <ErrorState title="This section crashed" error={this.state.error} onRetry={this.reset} />
      )
    }
    return this.props.children
  }
}
