import { Page, Locator } from '@playwright/test'

/**
 * Abstract base class for all page objects.
 * Provides shared navigate() and waitForLoad() using page-specific overrides.
 */
export abstract class BasePage {
	protected readonly page: Page
	protected abstract readonly loadIndicator: Locator

	/**
	 * URL path for direct navigation. Only navigable pages (e.g. HomePage) override this.
	 * Flow-only pages inherit the empty default — calling navigate() on them throws.
	 */
	protected readonly url: string = ''

	constructor(page: Page) {
		this.page = page
	}

	async navigate(): Promise<void> {
		if (!this.url) {
			throw new Error(
				`${this.constructor.name} does not support direct navigation — it is only reachable through the booking flow`
			)
		}
		await this.page.goto(this.url)
		await this.waitForLoad()
	}

	async waitForLoad(timeout = 30_000): Promise<void> {
		await this.loadIndicator.waitFor({ state: 'visible', timeout })
	}
}
