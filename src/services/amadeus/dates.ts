// src/services/amadeus/dates.ts

import { getAmadeusClient, delay } from "./client";
import { AIRPORT_NAMES } from "../../config/destinations";
import { SEARCH_CONFIG } from "../../config/search";
import type { CheapestDate } from "../../schemas/flight.schema";

/**
 * Search for cheapest dates for a single origin-destination pair
 */
export async function searchCheapestDates(
  origin: string,
  destination: string
): Promise<CheapestDate[]> {
  const client = getAmadeusClient();

  try {
    const response = await client.shopping.flightDates.get({
      origin,
      destination,
    });

    return response.data.map((item: any) => ({
      origin,
      originName: AIRPORT_NAMES[origin] || origin,
      destination,
      destinationName: AIRPORT_NAMES[destination] || destination,
      departureDate: item.departureDate,
      returnDate: item.returnDate,
      price: parseFloat(item.price.total),
      currency: "BRL",
    }));
  } catch (error: any) {
    // Retry on rate limit
    if (error?.response?.statusCode === 429) {
      console.log("⏳ Rate limit hit, retrying in 1 second...");
      await delay(1000);
      return searchCheapestDates(origin, destination);
    }

    console.error(`❌ Error searching cheapest dates ${origin}->${destination}:`, error);
    return [];
  }
}

/**
 * Search cheapest dates for multiple origin-destination pairs
 * Respects rate limits with delays between requests
 */
export async function searchCheapestDatesMultiple(
  origins: string[],
  destinations: string[]
): Promise<CheapestDate[]> {
  const results: CheapestDate[] = [];
  const delayMs = SEARCH_CONFIG.rateLimit.delayBetweenRequests;

  for (const origin of origins) {
    for (const destination of destinations) {
      const originName = AIRPORT_NAMES[origin] || origin;
      const destName = AIRPORT_NAMES[destination] || destination;
      console.log(`📅 Searching cheapest dates: ${originName} → ${destName}`);

      const dates = await searchCheapestDates(origin, destination);
      results.push(...dates);

      // Rate limit delay
      await delay(delayMs);
    }
  }

  return results.sort((a, b) => a.price - b.price);
}
