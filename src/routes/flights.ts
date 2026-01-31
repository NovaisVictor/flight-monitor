// src/routes/flights.ts
import { Elysia, t } from 'elysia'
import { searchFlightOffers } from '../services/amadeus'

export const flightsRoutes = new Elysia({ prefix: '/flights' })
  .get(
    '/search',
    async ({ query }) => {
      try {
        const flights = await searchFlightOffers({
          origin: query.origin || 'GRU',
          destination: query.destination,
          departureDate: query.departureDate,
          returnDate: query.returnDate,
        })

        return {
          success: true,
          data: flights,
          cheapest: flights[0],
          searchedAt: new Date().toISOString(),
        }
      } catch (error: any) {
        return {
          success: false,
          error: error.message,
        }
      }
    },
    {
      query: t.Object({
        origin: t.Optional(t.String({ minLength: 3, maxLength: 3 })),
        destination: t.String({ minLength: 3, maxLength: 3 }),
        departureDate: t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' }),
        returnDate: t.Optional(t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' })),
      }),
      detail: {
        tags: ['Flights'],
        summary: 'Search for flights',
        description: 'Search for flight offers between origin and destination',
      },
    }
  )
