import Amadeus from 'amadeus'
import type { FlightOffer } from '../schemas/flight.schema'

let amadeus: Amadeus | null = null

function getClient(): Amadeus {
  if (!amadeus) {
    amadeus = new Amadeus({
      clientId: process.env.AMADEUS_CLIENT_ID!,
      clientSecret: process.env.AMADEUS_CLIENT_SECRET!,
      hostname: 'test'
    })
  }
  return amadeus
}

function formatDuration(isoDuration: string): string {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/)
  if (!match) return isoDuration

  const hours = match[1] ? `${match[1]}h` : ''
  const minutes = match[2] ? `${match[2]}m` : ''

  return `${hours} ${minutes}`.trim()
}

export async function searchFlights(
  origin: string,
  destination: string,
  departureDate: string,
  returnDate?: string
): Promise<FlightOffer[]> {
  const response = await getClient().shopping.flightOffersSearch.get({
    originLocationCode: origin,
    destinationLocationCode: destination,
    departureDate,
    returnDate,
    adults: 1,
    currencyCode: 'BRL',
    max: 5
  })

  return response.data.map((offer: any) => ({
    price: parseFloat(offer.price.total),
    currency: offer.price.currency,
    origin,
    destination,
    departureDate,
    returnDate,
    airline: offer.validatingAirlineCodes[0],
    stops: offer.itineraries[0].segments.length - 1,
    duration: formatDuration(offer.itineraries[0].duration)
  }))
}
