export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  enableMocks: import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS === 'true',
  isDev: import.meta.env.DEV,
} as const
