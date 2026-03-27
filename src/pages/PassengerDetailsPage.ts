import { Page, Locator } from '@playwright/test'
import { BasePage } from './BasePage'
import type { PassengerId, FieldName } from '@models'

/**
 * Passenger Details Page — fluent API for booking form interactions.
 *
 * Usage:
 *   await page.passenger('ADULT1').fillFirstName('John')
 *   const error = await page.passenger('ADULT1').getError('FIRSTNAME')
 *   await page.contact.fillEmail('john@example.com')
 *   await page.submitButton.click()
 */
export class PassengerDetailsPage extends BasePage {
	protected readonly loadIndicator: Locator

	private readonly _form: Locator
	private readonly _submitButton: Locator

	constructor(page: Page) {
		super(page)
		this._form = page.locator('form#pax-form')
		this.loadIndicator = page.locator('div#passengerFormFields__component')
		this._submitButton = page.locator(
			'div#progressBarNavigation__component button.buttons__primary.buttons__fill'
		)
	}

	// ── Private locator builders ─────────────────────────────────

	private inputLocator(field: FieldName, passenger: PassengerId): Locator {
		return this._form.locator(`input#${field}${passenger}`)
	}

	private selectLocator(field: FieldName, passenger: PassengerId): Locator {
		return this._form.locator(`select#${field}${passenger}`)
	}

	private errorLocator(field: FieldName, passenger: PassengerId): Locator {
		return this._form.locator(`span#${field}${passenger}__errorMessage`)
	}

	// ── Fluent Getters ───────────────────────────────────────────

	/** Get passenger-specific form actions for any passenger on the booking. */
	passenger(id: PassengerId) {
		return {
			fillFirstName: async (value: string): Promise<void> => {
				await this.inputLocator('FIRSTNAME', id).fill(value)
			},
			fillSurname: async (value: string): Promise<void> => {
				await this.inputLocator('SURNAME', id).fill(value)
			},
			selectGender: async (value: string): Promise<void> => {
				await this.selectLocator('GENDER', id).selectOption(value)
			},
			getError: async (field: FieldName): Promise<string> => {
				const el = this.errorLocator(field, id)
				if (!(await el.isVisible())) return ''
				return (await el.textContent())?.trim() ?? ''
			},
			getErrorLocator: (field: FieldName): Locator => {
				return this.errorLocator(field, id)
			}
		}
	}

	/** Contact fields — only on Adult 1 (main booker). */
	get contact() {
		return {
			fillEmail: async (value: string): Promise<void> => {
				await this.inputLocator('EMAILADDRESS', 'ADULT1').fill(value)
			},
			fillMobile: async (value: string): Promise<void> => {
				await this.inputLocator('MOBILENUMBER', 'ADULT1').fill(value)
			},
			getEmailError: async (): Promise<string> => {
				const el = this.errorLocator('EMAILADDRESS', 'ADULT1')
				if (!(await el.isVisible())) return ''
				return (await el.textContent())?.trim() ?? ''
			},
			getMobileError: async (): Promise<string> => {
				const el = this.errorLocator('MOBILENUMBER', 'ADULT1')
				if (!(await el.isVisible())) return ''
				return (await el.textContent())?.trim() ?? ''
			}
		}
	}

	/** Submit / Book button in the progress bar. */
	get submitButton() {
		return {
			locator: this._submitButton,
			click: async (): Promise<void> => {
				await this._submitButton.click()
			},
			isVisible: async (): Promise<boolean> => {
				return await this._submitButton.isVisible()
			}
		}
	}

	/** Wait for at least one validation error to appear after form submission. */
	async waitForValidationErrors(): Promise<void> {
		await this._form.locator('span[id$="__errorMessage"]').first().waitFor({ state: 'visible' })
	}

	/** Count all currently visible error messages on the form. */
	async getVisibleErrorCount(): Promise<number> {
		const errors = this._form.locator('span[id$="__errorMessage"]')
		const all = await errors.all()
		let count = 0
		for (const el of all) {
			if (await el.isVisible()) count++
		}
		return count
	}
}
