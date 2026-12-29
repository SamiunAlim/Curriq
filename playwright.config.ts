import { defineConfig, devices } from '@playwright/test'
const live = process.env.BASE_URL
export default defineConfig({
  testDir: 'tests/e2e', timeout: 45_000, expect: { timeout: 12_000 }, fullyParallel: true, workers: 2, retries: live ? 1 : 0,
  reporter: live ? [['line'], ['./tests/e2e/deploy-reporter.ts']] : [['line']],
  use: { baseURL: live ?? 'http://127.0.0.1:4173', channel: 'chrome', screenshot: 'only-on-failure', trace: 'off' },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1366, height: 768 } } }],
  ...(live ? {} : { webServer: { command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: true } }),
})
