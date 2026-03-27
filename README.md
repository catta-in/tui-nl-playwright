# TUI.nl Holiday Booking — Playwright Automation

Automated E2E test for the TUI.nl holiday booking journey, built with **Playwright** and **TypeScript**.

## Setup

```bash
npm install
npx playwright install chromium
```

## Run Tests

```bash
npm test                # Run all tests
npm run test:headed     # Run with visible browser
npm run test:debug      # Step-through debug mode
npm run test:ui         # Playwright UI mode
npm run report          # View HTML report after run
```

## Code Quality

```bash
npm run lint            # Check for ESLint issues
npm run lint:fix        # Auto-fix ESLint issues
npm run format          # Format code with Prettier
npm run format:check    # Check formatting without writing
```

## Project Structure

```
tui-nl-playwright/
├── src/
│   ├── fixture.ts                  # Custom fixture (auto cookie dismiss)
│   ├── models/
│   │   ├── index.ts                # Barrel export
│   │   ├── booking.ts              # BookingData interface
│   │   ├── flights.ts              # FlightInfo interface
│   │   └── passengers.ts           # PassengerId, FieldName types
│   └── pages/
│       ├── BasePage.ts             # Abstract base — navigate() + waitForLoad()
│       ├── HomePage.ts             # Search form with fluent pickers
│       ├── SearchResultsPage.ts    # Hotel results (flow-only, no direct nav)
│       ├── HotelDetailsPage.ts     # Hotel info + Continue (flow-only)
│       ├── HolidaySummaryPage.ts   # Flight summary + Book Now (flow-only)
│       └── PassengerDetailsPage.ts # Passenger form + contact + validation
├── tests/
│   └── holidayBooking.spec.ts      # Complete booking journey + validation
├── playwright.config.ts
├── tsconfig.json
├── eslint.config.mjs               # ESLint 9 flat config + typescript-eslint
├── .prettierrc                     # Prettier config
├── .editorconfig                   # Editor consistency
└── package.json
```

## What the Test Covers

One test with well-organized `test.step()` blocks covering the full 12-step exercise:

| Step | Action                                                           | Assertion                                                         |
| ---- | ---------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1-2  | Open homepage, cookies auto-accepted via fixture                 | Page loads                                                        |
| 3    | Select random departure airport                                  | Non-empty name returned                                           |
| 4    | Select random available destination                              | Non-empty name returned                                           |
| 5    | Select available departure date                                  | Non-empty date returned                                           |
| 6    | Configure 2 adults + 1 child (random age from actual dropdown)   | Age ≥ 0                                                           |
| 7    | Search for holidays                                              | Result count > 0                                                  |
| 8    | Pick first hotel from results                                    | Non-empty hotel name                                              |
| 9    | Click Continue on hotel details                                  | Summary page loads                                                |
| 10   | Verify auto-assigned outbound and return flights                 | Both flight summaries present                                     |
| 11   | Click Book Now → passenger details                               | Passenger form loads                                              |
| 12a  | Submit empty form                                                | Errors for Adult 1 (5 fields), Adult 2, and Child 1               |
| 12b  | Fill invalid data (numbers in name, bad email, letters in phone) | Format errors differ from required errors (contextual validation) |

All selected data is printed to console per step and as a summary block.  
Structured booking data is also attached to the Playwright HTML report via `test.info().attach()`.

## Design Decisions

- **Fluent API page objects** — getters return `{ locator, ...methods }` objects, grouping related interactions logically (e.g., `homePage.departure.selectRandom()`, `homePage.guests.configure(2, 1)`)
- **Protected page, private locators** — `page` is `protected` (no test-level bypass), all locators are `private`; tests interact through fluent getters only
- **Navigable vs flow-only pages** — `BasePage.url` defaults to empty; only `HomePage` overrides it. Calling `navigate()` on a flow-only page throws a descriptive error. This prevents misuse while keeping `BasePage` clean
- **Typed `BookingData` model** — all booking data lives in a single typed object instead of loose variables, eliminating non-null assertions and enabling `test.info().attach()`
- **Typed passenger API** — `passenger(id)` with `PassengerId` and `FieldName` types enables type-safe form interaction for any passenger
- **Structured `FlightInfo`** — interface with `date`, `from`, `to`, `airline` fields; static `formatFlight()` for display
- **Assertions at every step** — each step validates its own output (non-empty names, result counts, flight data)
- **Contextual error validation** — step 12b compares format-error text against required-error text from 12a, proving the form distinguishes between "field missing" and "field has invalid format"
- **Soft assertions** for validation steps — collects all field errors before failing, giving a complete picture
- **Report integration** — booking data attached to HTML report as JSON via `test.info().attach()`
- **Child age from actual `<option>` elements** — reads the dropdown values instead of hardcoding 0-17
- **Stable selectors** — `data-test-id`, `aria-label`, and ID-based selectors
- **Reliable waits** — `waitFor({ state: 'visible' })` for picker panels, `waitForLoad()` for page transitions
- **Cookie handling** — `page.addLocatorHandler()` auto-dismisses consent popup without polluting test logic
- **1 retry for flakiness** — live third-party site with random selections benefits from a safety retry; traces captured on failure via `trace: 'retain-on-failure'`
- **ESLint + Prettier** — enforced code style consistency with `eslint.config.mjs` (flat config) and `.prettierrc`

## API Examples

```typescript
// HomePage — fluent getters group picker interactions
const departure = await homePage.departure.selectRandom()
const date = await homePage.datePicker.selectAvailable()
await homePage.guests.configure(2, 1)
const childAge = await homePage.guests.selectRandomChildAge()
await homePage.searchButton.click()

// SearchResultsPage — collection-style getter
const count = await searchResultsPage.hotels.count()
const hotelName = await searchResultsPage.hotels.selectFirst()

// HolidaySummaryPage — structured flight data
const flights = await summaryPage.flights.getSummary()
console.log(HolidaySummaryPage.formatFlight(flights.outbound))

// PassengerDetailsPage — typed passenger method
await passengerDetailsPage.passenger('ADULT1').fillFirstName('John')
const error = await passengerDetailsPage.passenger('ADULT2').getError('SURNAME')
await passengerDetailsPage.contact.fillEmail('john@example.com')

// Booking data attached to HTML report
await test.info().attach('Booking Summary', {
	body: JSON.stringify(booking, null, 2),
	contentType: 'application/json'
})
```

## Note on Flight Selection (Step 10)

TUI.nl auto-assigns flights based on the departure airport, destination, and date selected earlier in the booking flow. The summary page displays the assigned outbound and return flights — there is no separate "pick a flight" interaction. The test verifies the assigned flights are present and captures their details for traceability.
