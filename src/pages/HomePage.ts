import { Page, Locator } from '@playwright/test'
import { BasePage } from './BasePage'

/**
 * TUI.nl Home Page — holiday search form.
 * Fluent getters group related locators and actions for each picker.
 */
export class HomePage extends BasePage {
	protected readonly loadIndicator: Locator
	protected readonly url = '/h/nl'

	// Search form
	private readonly _departureInput: Locator
	private readonly _destinationListBtn: Locator
	private readonly _dateInput: Locator
	private readonly _roomsGuestsInput: Locator
	private readonly _searchButton: Locator

	// Departure picker
	private readonly _departurePicker: Locator
	private readonly _airportOptions: Locator
	private readonly _saveDepartureBtn: Locator

	// Destination picker
	private readonly _destinationPicker: Locator
	private readonly _availableDestinations: Locator
	private readonly _saveDestinationBtn: Locator

	// Date picker
	private readonly _datePicker: Locator
	private readonly _availableDays: Locator
	private readonly _nextMonthBtn: Locator
	private readonly _currentMonthLabel: Locator
	private readonly _saveDateBtn: Locator

	// Rooms & Guests
	private readonly _roomsPanel: Locator
	private readonly _adultsSelect: Locator
	private readonly _childrenSelect: Locator
	private readonly _saveRoomsBtn: Locator

	constructor(page: Page) {
		super(page)

		const searchForm = page.locator('div#choiceSearch__component')
		this.loadIndicator = searchForm

		// Search form trigger fields
		this._departureInput = searchForm.locator('input[data-test-id="airport-input"]')
		this._destinationListBtn = searchForm.locator(
			'.Package__destinations .inputs__children span:has-text("List")'
		)
		this._dateInput = searchForm.locator('input[data-test-id="departure-date-input"]')
		this._roomsGuestsInput = searchForm.locator('input[data-test-id="rooms-and-guest-input"]')
		this._searchButton = searchForm.locator('button[data-test-id="search-button"]')

		// Departure airport picker panel
		this._departurePicker = page.locator('section[aria-label="airports"]')
		this._airportOptions = this._departurePicker.locator(
			'ul.SelectAirports__listStyle > li > label'
		)
		this._saveDepartureBtn = this._departurePicker.locator(
			'span[aria-label="Save airports"] button'
		)

		// Destination picker panel
		this._destinationPicker = page.locator('section[aria-label="destinations"]')
		this._availableDestinations = this._destinationPicker.locator(
			'a.DestinationsList__link:not(.DestinationsList__disabled)'
		)
		this._saveDestinationBtn = this._destinationPicker.locator(
			'span[aria-label="Save destinations"] button'
		)

		// Date picker calendar
		this._datePicker = page.locator('section[aria-label="Departure date"]')
		this._availableDays = this._datePicker.locator(
			'td.SelectLegacyDate__cell.SelectLegacyDate__available'
		)
		this._nextMonthBtn = this._datePicker.locator('a.SelectLegacyDate__monthNavigator').last()
		this._currentMonthLabel = this._datePicker.locator(
			'.SelectLegacyDate__monthSelector .inputs__selectText'
		)
		this._saveDateBtn = this._datePicker.locator(
			'span[aria-label="Save Departure date"] button'
		)

		// Rooms & Guests configuration panel
		this._roomsPanel = page.locator('section[aria-label="room and guest"]')
		this._adultsSelect = this._roomsPanel.locator('div[aria-label="adult select"] select')
		this._childrenSelect = this._roomsPanel.locator('div[aria-label="child select"] select')
		this._saveRoomsBtn = this._roomsPanel.locator(
			'span[aria-label="Save room and guest"] button'
		)
	}

	// ── Fluent Getters ──────────────────────────────────────────

	/** Departure airport picker — open, select random, save. */
	get departure() {
		return {
			locator: this._departureInput,
			isVisible: async (): Promise<boolean> => {
				return await this._departureInput.isVisible()
			},
			selectRandom: async (): Promise<string> => {
				await this._departureInput.click()
				await this._departurePicker.waitFor({ state: 'visible' })

				const options = await this._airportOptions.all()
				if (options.length === 0) throw new Error('No departure airports available')

				const pick = options[Math.floor(Math.random() * options.length)]
				const name = (await pick.locator('span.inputs__text').textContent())?.trim() ?? ''

				await pick.click()
				await this._saveDepartureBtn.click()
				return name
			}
		}
	}

	/** Destination picker — open list view, select random available, save. */
	get destination() {
		return {
			locator: this._destinationListBtn,
			isVisible: async (): Promise<boolean> => {
				return await this._destinationListBtn.isVisible()
			},
			selectRandom: async (): Promise<string> => {
				await this._destinationListBtn.click()
				await this._destinationPicker.waitFor({ state: 'visible' })

				const options = await this._availableDestinations.all()
				if (options.length === 0) throw new Error('No destinations available')

				const pick = options[Math.floor(Math.random() * options.length)]
				const name = (await pick.textContent())?.trim() ?? ''

				await pick.click()
				await this._saveDestinationBtn.click()
				return name
			}
		}
	}

	/** Date picker — open calendar, navigate months if needed, select random available date. */
	get datePicker() {
		return {
			locator: this._dateInput,
			isVisible: async (): Promise<boolean> => {
				return await this._dateInput.isVisible()
			},
			selectAvailable: async (): Promise<string> => {
				await this._dateInput.click()
				await this._datePicker.waitFor({ state: 'visible' })

				// Navigate forward if no dates available in current month
				let count = await this._availableDays.count()
				let attempts = 0
				while (count === 0 && attempts++ < 12) {
					await this._nextMonthBtn.click()
					await this.page.waitForLoadState('domcontentloaded')
					count = await this._availableDays.count()
				}
				if (count === 0) throw new Error('No available dates found within 12 months')

				const month = (await this._currentMonthLabel.textContent())?.trim() ?? ''
				const days = await this._availableDays.all()
				const pick = days[Math.floor(Math.random() * days.length)]
				const dayText = (await pick.textContent())?.trim() ?? ''

				await pick.click()
				await this._saveDateBtn.click()
				return `${dayText} ${month}`
			}
		}
	}

	/** Rooms & Guests panel — configure adults, children, child ages. */
	get guests() {
		return {
			locator: this._roomsGuestsInput,
			isVisible: async (): Promise<boolean> => {
				return await this._roomsGuestsInput.isVisible()
			},
			configure: async (adults: number, children: number): Promise<void> => {
				await this._roomsGuestsInput.click()
				await this._roomsPanel.waitFor({ state: 'visible' })
				await this._adultsSelect.selectOption(String(adults))
				await this._childrenSelect.selectOption(String(children))
			},
			selectRandomChildAge: async (childIndex = 0): Promise<number> => {
				const ageSelect = this._roomsPanel
					.locator('li[aria-label="age select"] select')
					.nth(childIndex)
				await ageSelect.waitFor({ state: 'visible' })

				const options = await ageSelect.locator('option').allTextContents()
				const numericAges = options.map(Number).filter((n) => !isNaN(n))
				if (numericAges.length === 0) throw new Error('No child age options available')

				const age = numericAges[Math.floor(Math.random() * numericAges.length)]
				await ageSelect.selectOption(String(age))
				return age
			},
			save: async (): Promise<void> => {
				await this._saveRoomsBtn.click()
			}
		}
	}

	/** Search button. */
	get searchButton() {
		return {
			locator: this._searchButton,
			click: async (): Promise<void> => {
				await this._searchButton.click()
			},
			isVisible: async (): Promise<boolean> => {
				return await this._searchButton.isVisible()
			}
		}
	}
}
