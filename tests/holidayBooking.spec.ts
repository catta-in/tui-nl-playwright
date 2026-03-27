import { test, expect } from '@fixture'
import type { BookingData } from '@models'
import { HomePage } from '@pages/HomePage'
import { SearchResultsPage } from '@pages/SearchResultsPage'
import { HotelDetailsPage } from '@pages/HotelDetailsPage'
import { HolidaySummaryPage } from '@pages/HolidaySummaryPage'
import { PassengerDetailsPage } from '@pages/PassengerDetailsPage'

test.describe('TUI.nl Holiday Booking Journey', () => {
	test('Search, book, and validate passenger form', async ({ tuiPage }) => {
		const homePage = new HomePage(tuiPage)
		const searchResultsPage = new SearchResultsPage(tuiPage)
		const hotelDetailsPage = new HotelDetailsPage(tuiPage)
		const holidaySummaryPage = new HolidaySummaryPage(tuiPage)
		const passengerDetailsPage = new PassengerDetailsPage(tuiPage)

		// Typed booking data — populated throughout the journey
		const booking: BookingData = {
			departure: '',
			destination: '',
			date: '',
			adults: 2,
			children: 1,
			childAge: 0,
			hotelName: '',
			outboundFlight: { date: '', from: '', to: '', airline: '' },
			returnFlight: { date: '', from: '', to: '', airline: '' }
		}

		// Required-field errors saved in 12a for contextual comparison in 12b
		let requiredNameError = ''
		let requiredEmailError = ''

		await test.step('Step 1-2: Open homepage (cookies auto-accepted)', async () => {
			await homePage.navigate()
		})

		await test.step('Step 3: Select a random departure airport', async () => {
			booking.departure = await homePage.departure.selectRandom()
			expect(booking.departure, 'Departure airport name should not be empty').toBeTruthy()
			console.log(`Departure: ${booking.departure}`)
		})

		await test.step('Step 4: Select a random destination', async () => {
			booking.destination = await homePage.destination.selectRandom()
			expect(booking.destination, 'Destination name should not be empty').toBeTruthy()
			console.log(`Destination: ${booking.destination}`)
		})

		await test.step('Step 5: Select an available departure date', async () => {
			booking.date = await homePage.datePicker.selectAvailable()
			expect(booking.date, 'Selected date should not be empty').toBeTruthy()
			console.log(`Date: ${booking.date}`)
		})

		await test.step('Step 6: Configure 2 adults and 1 child with random age', async () => {
			await homePage.guests.configure(booking.adults, booking.children)
			booking.childAge = await homePage.guests.selectRandomChildAge()
			expect(
				booking.childAge,
				'Child age should be a non-negative number'
			).toBeGreaterThanOrEqual(0)
			await homePage.guests.save()
			console.log(
				`Guests: ${booking.adults} adults, ${booking.children} child (age ${booking.childAge})`
			)
		})

		await test.step('Step 7: Search for holidays', async () => {
			await homePage.searchButton.click()
			await searchResultsPage.waitForLoad(60_000)
			const resultCount = await searchResultsPage.hotels.count()
			expect(resultCount, 'Search should return at least one hotel').toBeGreaterThan(0)
			console.log(`Search results: ${resultCount} hotels found`)
		})

		await test.step('Step 8: Pick the first available hotel', async () => {
			booking.hotelName = await searchResultsPage.hotels.selectFirst()
			expect(booking.hotelName, 'Hotel name should not be empty').toBeTruthy()
			console.log(`Hotel: ${booking.hotelName}`)
			await hotelDetailsPage.waitForLoad()
		})

		await test.step('Step 9: Click Continue on hotel details', async () => {
			await hotelDetailsPage.continueButton.click()
			await holidaySummaryPage.waitForLoad()
		})

		await test.step('Step 10: Verify selected flights', async () => {
			// Flights are auto-assigned based on departure/destination/date selection.
			// We verify the assigned flights are present and log them for traceability.
			const flights = await holidaySummaryPage.flights.getSummary()
			booking.outboundFlight = flights.outbound
			booking.returnFlight = flights.return
			expect(booking.outboundFlight.from, 'Outbound departure should be present').toBeTruthy()
			expect(booking.returnFlight.from, 'Return departure should be present').toBeTruthy()
			console.log(`Outbound: ${HolidaySummaryPage.formatFlight(booking.outboundFlight)}`)
			console.log(`Return:   ${HolidaySummaryPage.formatFlight(booking.returnFlight)}`)
		})

		await test.step('Step 11: Continue to passenger details', async () => {
			await holidaySummaryPage.bookNowButton.click()
			await passengerDetailsPage.waitForLoad()
		})

		// Attach structured booking data to the Playwright HTML report
		await test.info().attach('Booking Summary', {
			body: JSON.stringify(booking, null, 2),
			contentType: 'application/json'
		})

		// Print booking summary to console
		console.log('\n══════════════════════════════════════')
		console.log('  BOOKING SUMMARY')
		console.log('══════════════════════════════════════')
		console.log(`  Departure:   ${booking.departure}`)
		console.log(`  Destination: ${booking.destination}`)
		console.log(`  Date:        ${booking.date}`)
		console.log(
			`  Guests:      ${booking.adults} adults, ${booking.children} child (age ${booking.childAge})`
		)
		console.log(`  Hotel:       ${booking.hotelName}`)
		console.log(`  Outbound:    ${HolidaySummaryPage.formatFlight(booking.outboundFlight)}`)
		console.log(`  Return:      ${HolidaySummaryPage.formatFlight(booking.returnFlight)}`)
		console.log('══════════════════════════════════════\n')

		await test.step('Step 12a: Submit empty form — verify required field errors', async () => {
			await passengerDetailsPage.submitButton.click()
			await passengerDetailsPage.waitForValidationErrors()

			// Adult 1 (Main Booker) — all fields should show errors
			const adult1 = passengerDetailsPage.passenger('ADULT1')
			const a1FirstName = await adult1.getError('FIRSTNAME')
			const a1Surname = await adult1.getError('SURNAME')
			const a1Gender = await adult1.getError('GENDER')
			const a1Email = await passengerDetailsPage.contact.getEmailError()
			const a1Mobile = await passengerDetailsPage.contact.getMobileError()

			expect.soft(a1FirstName, 'Adult 1: first name error').toBeTruthy()
			expect.soft(a1Surname, 'Adult 1: surname error').toBeTruthy()
			expect.soft(a1Gender, 'Adult 1: gender error').toBeTruthy()
			expect.soft(a1Email, 'Adult 1: email error').toBeTruthy()
			expect.soft(a1Mobile, 'Adult 1: mobile error').toBeTruthy()

			console.log('Adult 1 (Main Booker) errors:')
			console.log(`  First name: "${a1FirstName}"`)
			console.log(`  Surname:    "${a1Surname}"`)
			console.log(`  Gender:     "${a1Gender}"`)
			console.log(`  Email:      "${a1Email}"`)
			console.log(`  Mobile:     "${a1Mobile}"`)

			// Adult 2 — name and gender required
			const adult2 = passengerDetailsPage.passenger('ADULT2')
			const a2FirstName = await adult2.getError('FIRSTNAME')
			const a2Surname = await adult2.getError('SURNAME')

			expect.soft(a2FirstName, 'Adult 2: first name error').toBeTruthy()
			expect.soft(a2Surname, 'Adult 2: surname error').toBeTruthy()

			console.log('Adult 2 errors:')
			console.log(`  First name: "${a2FirstName}"`)
			console.log(`  Surname:    "${a2Surname}"`)

			// Child 1 — name required
			const child1 = passengerDetailsPage.passenger('CHILD1')
			const c1FirstName = await child1.getError('FIRSTNAME')
			const c1Surname = await child1.getError('SURNAME')

			expect.soft(c1FirstName, 'Child 1: first name error').toBeTruthy()
			expect.soft(c1Surname, 'Child 1: surname error').toBeTruthy()

			console.log('Child 1 errors:')
			console.log(`  First name: "${c1FirstName}"`)
			console.log(`  Surname:    "${c1Surname}"`)

			const totalErrors = await passengerDetailsPage.getVisibleErrorCount()
			console.log(`\nTotal validation errors: ${totalErrors}`)
			expect(totalErrors, 'Empty form should show multiple errors').toBeGreaterThanOrEqual(5)

			// Save required-field error text for contextual comparison in step 12b
			requiredNameError = a1FirstName
			requiredEmailError = a1Email
		})

		await test.step('Step 12b: Fill invalid data — verify format-specific errors', async () => {
			const adult1 = passengerDetailsPage.passenger('ADULT1')

			// Fill Adult 1 with invalid values
			await adult1.fillFirstName('123!@#')
			await passengerDetailsPage.contact.fillEmail('not-an-email')
			await passengerDetailsPage.contact.fillMobile('abc')

			await passengerDetailsPage.submitButton.click()
			await passengerDetailsPage.waitForValidationErrors()

			const firstNameErr = await adult1.getError('FIRSTNAME')
			const emailErr = await passengerDetailsPage.contact.getEmailError()
			const mobileErr = await passengerDetailsPage.contact.getMobileError()

			expect.soft(firstNameErr, 'Invalid name should show error').toBeTruthy()
			expect.soft(emailErr, 'Invalid email should show error').toBeTruthy()
			expect.soft(mobileErr, 'Invalid mobile should show error').toBeTruthy()

			// Verify contextual validation — format errors should differ from required-field errors.
			// This proves the form distinguishes between "field missing" and "field has invalid format".
			expect
				.soft(firstNameErr, 'Name format error should differ from required-field error')
				.not.toBe(requiredNameError)
			expect
				.soft(emailErr, 'Email format error should differ from required-field error')
				.not.toBe(requiredEmailError)

			console.log('Format validation errors (Adult 1):')
			console.log(
				`  First name ("123!@#"):     "${firstNameErr}" (was: "${requiredNameError}")`
			)
			console.log(`  Email ("not-an-email"):    "${emailErr}" (was: "${requiredEmailError}")`)
			console.log(`  Mobile ("abc"):            "${mobileErr}"`)

			const totalErrors = await passengerDetailsPage.getVisibleErrorCount()
			console.log(`Total errors after invalid input: ${totalErrors}`)
			expect(totalErrors, 'Errors should persist for invalid input').toBeGreaterThan(0)
		})
	})
})
