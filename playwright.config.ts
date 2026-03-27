import { defineConfig } from '@playwright/test'

export default defineConfig({
	testDir: './tests',
	timeout: 120_000,
	expect: {
		timeout: 10_000
	},
	fullyParallel: false,
	retries: 1,
	workers: 1,
	reporter: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: 'https://www.tui.nl',
		viewport: { width: 1920, height: 1080 },
		actionTimeout: 15_000,
		navigationTimeout: 30_000,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
		video: 'retain-on-failure'
	},
	projects: [
		{
			name: 'e2e',
			testMatch: '**/*.spec.ts'
		}
	]
})
