import { Page, Locator } from '@playwright/test'
import { BasePage } from './BasePage'

/**
 * Hotel Details Page — hotel info with a Continue button in the progress bar.
 */
export class HotelDetailsPage extends BasePage {
	protected readonly loadIndicator: Locator

	private readonly _continueButton: Locator

	constructor(page: Page) {
		super(page)
		this.loadIndicator = page.locator('div#headerContainer__component')
		this._continueButton = page.locator(
			'div#progressBarNavigation__component button.buttons__primary.buttons__fill'
		)
	}

	/** Continue button in the progress bar. */
	get continueButton() {
		return {
			locator: this._continueButton,
			click: async (): Promise<void> => {
				await this._continueButton.click()
			},
			isVisible: async (): Promise<boolean> => {
				return await this._continueButton.isVisible()
			}
		}
	}
}
