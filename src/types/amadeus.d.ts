// src/types/amadeus.d.ts
declare module 'amadeus' {
  interface AmadeusConfig {
    clientId: string
    clientSecret: string
    hostname?: 'test' | 'production'
  }

  interface FlightOffersSearchParams {
    originLocationCode: string
    destinationLocationCode: string
    departureDate: string
    returnDate?: string
    adults: number
    currencyCode?: string
    max?: number
  }

  interface FlightOffer {
    id: string
    price: {
      total: string
      currency: string
    }
    validatingAirlineCodes: string[]
    itineraries: Array<{
      duration: string
      segments: Array<{
        departure: { iataCode: string; at: string }
        arrival: { iataCode: string; at: string }
        carrierCode: string
        number: string
      }>
    }>
  }

  interface FlightOffersResponse {
    data: FlightOffer[]
  }

  interface FlightDatesParams {
    origin: string
    destination: string
  }

  interface FlightDateOffer {
    departureDate: string
    returnDate: string
    price: {
      total: string
    }
  }

  interface FlightDatesResponse {
    data: FlightDateOffer[]
  }

  interface FlightDestinationsParams {
    origin: string
    maxPrice?: number
    departureDate?: string
    duration?: string
  }

  interface FlightDestinationOffer {
    destination: string
    departureDate: string
    returnDate: string
    price: {
      total: string
    }
  }

  interface FlightDestinationsResponse {
    data: FlightDestinationOffer[]
  }

  class Amadeus {
    constructor(config: AmadeusConfig)
    shopping: {
      flightOffersSearch: {
        get(params: FlightOffersSearchParams): Promise<FlightOffersResponse>
      }
      flightDates: {
        get(params: FlightDatesParams): Promise<FlightDatesResponse>
      }
      flightDestinations: {
        get(params: FlightDestinationsParams): Promise<FlightDestinationsResponse>
      }
    }
  }

  export default Amadeus
}
