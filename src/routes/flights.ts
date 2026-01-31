// src/schemas/flight.schema.ts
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
  duration: z.string() // ex: "PT12H30M"
})

export type FlightOffer = z.infer<typeof flightOfferSchema>
