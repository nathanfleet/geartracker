import { defineConfig, devices } from '@playwright/test';

const PORT = 5174;

// E2E runs against `vite dev` (workerd + local D1) and signs in with the dev-only identity header.
// Each test uses its own email, so tests are isolated by user (AD-3) and can run in parallel.
export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] } },
		{
			name: 'phone-375',
			use: {
				...devices['Desktop Chrome'],
				viewport: { width: 375, height: 812 },
				hasTouch: true,
				isMobile: true
			}
		}
	],
	webServer: {
		command: `npm run db:migrate:local && npx vite dev --port ${PORT} --strictPort`,
		url: `http://localhost:${PORT}/robots.txt`,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
