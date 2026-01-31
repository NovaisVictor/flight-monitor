// src/services/amadeus/offers.ts

import { getAmadeusClient, delay } from "./client";
import { SEARCH_CONFIG } from "../../config/search";
import type { FlightOffer, FlightSegment } from "../../schemas/flight.schema";

interface SearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  adults?: number;
  maxPrice?: number;
  maxStopovers?: number;
}

/**
 * Search for flight offers using Amadeus Flight Offers Search API
 */
export async function searchFlightOffers(
  params: SearchParams
): Promise<FlightOffer[]> {
  const client = getAmadeusClient();

  try {
    const response = await client.shopping.flightOffersSearch.get({
      originLocationCode: params.origin,
      destinationLocationCode: params.destination,
      departureDate: params.departureDate,
      returnDate: params.returnDate,
      adults: params.adults || 1,
      currencyCode: "BRL",
      max: 10,
    });

    const offers = response.data.map((offer: any) => parseFlightOffer(offer, params));

    // Apply filters
    let filtered = offers;

    if (params.maxPrice) {
      filtered = filtered.filter((o) => o.price <= params.maxPrice!);
    }

    if (params.maxStopovers !== undefined) {
      filtered = filtered.filter((o) => o.stops <= params.maxStopovers!);
    }

    return filtered.sort((a, b) => a.price - b.price);
  } catch (error: any) {
    // Retry on rate limit
    if (error?.response?.statusCode === 429) {
      console.log("⏳ Rate limit hit, retrying in 1 second...");
      await delay(1000);
      return searchFlightOffers(params);
    }

    console.error(`❌ Error searching flights ${params.origin}->${params.destination}:`, error);
    throw error;
  }
}

/**
 * Parse raw Amadeus offer data into FlightOffer type
 */
function parseFlightOffer(offer: any, params: SearchParams): FlightOffer {
  const outbound = offer.itineraries[0];
  const inbound = offer.itineraries[1];

  return {
    id: offer.id,
    price: parseFloat(offer.price.total),
    currency: offer.price.currency,
    origin: params.origin,
    destination: params.destination,
    departureDate: params.departureDate,
    returnDate: params.returnDate,
    outboundDuration: formatDuration(outbound.duration),
    inboundDuration: inbound ? formatDuration(inbound.duration) : undefined,
    airline: offer.validatingAirlineCodes[0],
    stops: outbound.segments.length - 1,
    segments: outbound.segments.map(parseSegment),
    duration: formatDuration(outbound.duration), // Legacy field
  };
}

/**
 * Format ISO 8601 duration to human-readable format
 * Example: PT10H30M -> "10h 30m"
 */
function formatDuration(iso: string): string {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return iso;

  const h = match[1] ? `${match[1]}h` : "";
  const m = match[2] ? `${match[2]}m` : "";

  return `${h} ${m}`.trim();
}

/**
 * Parse flight segment data
 */
function parseSegment(seg: any): FlightSegment {
  return {
    from: seg.departure.iataCode,
    to: seg.arrival.iataCode,
    departure: seg.departure.at,
    arrival: seg.arrival.at,
    airline: seg.carrierCode,
    flightNumber: `${seg.carrierCode}${seg.number}`,
  };
}
