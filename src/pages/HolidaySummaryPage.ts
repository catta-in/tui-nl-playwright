import { Page, Locator } from '@playwright/test'
import { BasePage } from './BasePage'
import type { FlightInfo } from '@models'

/**
 * Holiday Summary Page — flight review and Book Now.
 */
export class HolidaySummaryPage extends BasePage {
	protected readonly loadIndicator: Locator

	private readonly _flightCards: Locator
	private readonly _bookNowButton: Locator

	constructor(page: Page) {
		super(page)
		this.loadIndicator = page.locator('div#HolidaySummaryWithPhoto__component')
		this._flightCards = page.locator(
			'div#YourFlightsSummary__component div.Itinerary__itineraryCard'
		)
		this._bookNowButton = page.locator(
			'div#PriceDiscountBreakDownV2__component button.buttons__primary'
		)
	}

	/** Flight cards — outbound and return summaries. */
	get flights() {
		return {
			locator: this._flightCards,
			count: async (): Promise<number> => {
				return await this._flightCards.count()
			},
			getOutbound: async (): Promise<FlightInfo> => {
				return await this.parseFlightCard(this._flightCards.first())
			},
			getReturn: async (): Promise<FlightInfo> => {
				return await this.parseFlightCard(this._flightCards.last())
			},
			getSummary: async (): Promise<{ outbound: FlightInfo; return: FlightInfo }> => {
				const flightSection = this.page.locator('div#YourFlightsSummary__component')
				await flightSection.waitFor({ state: 'visible' })
				const outbound = await this.parseFlightCard(this._flightCards.first())
				const returnFlight = await this.parseFlightCard(this._flightCards.last())
				return { outbound, return: returnFlight }
			}
		}
	}

	/** Book Now button. */
	get bookNowButton() {
		return {
			locator: this._bookNowButton,
			click: async (): Promise<void> => {
				await this._bookNowButton.click()
			},
			isVisible: async (): Promise<boolean> => {
				return await this._bookNowButton.isVisible()
			}
		}
	}

	/** Extract structured info from a single flight card. */
	private async parseFlightCard(card: Locator): Promise<FlightInfo> {
		const date = (await card.locator('span.Itinerary__date').textContent())?.trim() ?? ''
		const from =
			(
				await card.locator('div.Itinerary__departureLocation').first().textContent()
			)?.trim() ?? ''
		const to =
			(await card.locator('div.Itinerary__departureLocation').last().textContent())?.trim() ??
			''
		const airline =
			(await card.locator('p.Itinerary__airlinesName').textContent())?.trim() ?? ''
		return { date, from, to, airline }
	}

	/** Format a FlightInfo object into a readable string. */
	static formatFlight(flight: FlightInfo): string {
		return `${flight.date} | ${flight.from} → ${flight.to} | ${flight.airline}`
	}
}
