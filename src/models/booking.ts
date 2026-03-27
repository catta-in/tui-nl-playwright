import type { FlightInfo } from './flights'

/** Complete booking data collected throughout the journey. */
export interface BookingData {
	departure: string
	destination: string
	date: string
	adults: number
	children: number
	childAge: number
	hotelName: string
	outboundFlight: FlightInfo
	returnFlight: FlightInfo
}
