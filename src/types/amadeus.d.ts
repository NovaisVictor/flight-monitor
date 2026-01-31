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

  class Amadeus {
    constructor(config: AmadeusConfig)
    shopping: {
      flightOffersSearch: {
        get(params: FlightOffersSearchParams): Promise<FlightOffersResponse>
      }
    }
  }

  export default Amadeus
}
