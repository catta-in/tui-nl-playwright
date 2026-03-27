import { test as base, Page } from '@playwright/test'

export const test = base.extend<{ tuiPage: Page }>({
	tuiPage: async ({ page }, use) => {
		// Auto-dismiss cookie consent popup whenever it appears
		await page.addLocatorHandler(page.locator('div#cmBannerDescription'), async () => {
			await page.locator('button#cmCloseBanner').click()
		})
		await use(page)
	}
})

export { expect } from '@playwright/test'
