import { fileURLToPath, URL } from 'node:url'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      // React Compiler (stable 1.x) through Babel. Auto-memoizes components,
      // so manual useMemo/useCallback is only used where it is measurably needed.
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
      mode === 'analyze' &&
        visualizer({ filename: 'dist/stats.html', gzipSize: true, brotliSize: true, open: false }),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      // Same-origin proxy to Spring Boot in development: cookies (refresh token,
      // XSRF-TOKEN) stay first-party and no CORS setup is needed locally.
      proxy: {
        '/api': {
          target: env.VITE_DEV_PROXY_TARGET || 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
    build: {
      target: 'es2022',
      sourcemap: mode === 'analyze',
      rolldownOptions: {
        output: {
          // Long-lived vendor chunks: charts change rarely, so browsers keep them cached.
          codeSplitting: {
            groups: [
              { name: 'charts', test: /node_modules[\\/](recharts|d3-[a-z-]+|victory-vendor|decimal\.js-light)/ },
              { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
            ],
          },
        },
      },
    },
  }
})
