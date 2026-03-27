import { Page, Locator } from '@playwright/test'
import { BasePage } from './BasePage'

/**
 * Search Results Page — hotel list after searching.
 */
export class SearchResultsPage extends BasePage {
	protected readonly loadIndicator: Locator

	private readonly _hotelCards: Locator

	constructor(page: Page) {
		super(page)
		this.loadIndicator = page.locator('div[data-test-id="search-results-list"]')
		this._hotelCards = this.loadIndicator.locator('section[data-test-id="result-item"]')
	}

	/** Hotel result cards — count and select. */
	get hotels() {
		return {
			locator: this._hotelCards,
			count: async (): Promise<number> => {
				return await this._hotelCards.count()
			},
			selectFirst: async (): Promise<string> => {
				const card = this._hotelCards.first()
				const name =
					(await card.locator('a[data-test-id="hotel-name"]').textContent())?.trim() ?? ''
				await card
					.locator(
						'.ResultListItemV2__desktopPackagePrice button[data-test-id="continue-button"]'
					)
					.click()
				return name
			}
		}
	}
}
