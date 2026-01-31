import { z } from 'zod'

export const flightOfferSchema = z.object({
  price: z.number(),
  currency: z.string(),
  origin: z.string().length(3),
  destination: z.string().length(3),
  departureDate: z.string(),
  returnDate: z.string().optional(),
  airline: z.string(),
  stops: z.number(),
  duration: z.string()
})

export const searchFlightsQuerySchema = z.object({
  origin: z.string().length(3).optional().default('GRU'),
  destination: z.string().length(3),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
})

export const flightSearchResponseSchema = z.object({
  success: z.boolean(),
  data: z.array(flightOfferSchema),
  cheapest: flightOfferSchema.optional(),
  searchedAt: z.string()
})

export type FlightOffer = z.infer<typeof flightOfferSchema>
export type SearchFlightsQuery = z.infer<typeof searchFlightsQuerySchema>
