import { z } from 'zod'

// Segment schema for detailed flight information
export const segmentSchema = z.object({
  from: z.string(),
  to: z.string(),
  departure: z.string(),
  arrival: z.string(),
  airline: z.string(),
  flightNumber: z.string(),
})

// Enhanced flight offer schema with new fields
export const flightOfferSchema = z.object({
  id: z.string(),
  price: z.number(),
  currency: z.string(),
  origin: z.string().length(3),
  destination: z.string().length(3),
  departureDate: z.string(),
  returnDate: z.string().optional(),
  outboundDuration: z.string(), // Formatted duration (e.g., "10h 30m")
  inboundDuration: z.string().optional(), // Return flight duration
  airline: z.string(),
  stops: z.number(),
  segments: z.array(segmentSchema).optional(), // Detailed segment information
  // Keep legacy duration field for backward compatibility
  duration: z.string().optional(),
})

// Cheapest Date Search schema
export const cheapestDateSchema = z.object({
  origin: z.string(),
  originName: z.string(),
  destination: z.string(),
  destinationName: z.string(),
  departureDate: z.string(),
  returnDate: z.string(),
  price: z.number(),
  currency: z.string(),
})

// Inspiration Search schema
export const inspirationSchema = z.object({
  origin: z.string(),
  originName: z.string(),
  destination: z.string(),
  destinationName: z.string(),
  departureDate: z.string(),
  returnDate: z.string(),
  price: z.number(),
  currency: z.string(),
})

// API query schemas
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

// Type exports
export type FlightOffer = z.infer<typeof flightOfferSchema>
export type FlightSegment = z.infer<typeof segmentSchema>
export type CheapestDate = z.infer<typeof cheapestDateSchema>
export type Inspiration = z.infer<typeof inspirationSchema>
export type SearchFlightsQuery = z.infer<typeof searchFlightsQuerySchema>
