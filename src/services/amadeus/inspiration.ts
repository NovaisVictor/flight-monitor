// src/services/amadeus/inspiration.ts

import { getAmadeusClient, delay } from "./client";
import { AIRPORT_NAMES } from "../../config/destinations";
import { SEARCH_CONFIG } from "../../config/search";
import type { Inspiration } from "../../schemas/flight.schema";

interface InspirationOptions {
  maxPrice?: number;
  departureDate?: string;
  duration?: string; // e.g., "1,2,3" for 1-3 weeks
}

/**
 * Search for inspiration destinations from a single origin
 * Returns cheapest destinations worldwide or within price limit
 */
export async function searchInspiration(
  origin: string,
  options?: InspirationOptions
): Promise<Inspiration[]> {
  const client = getAmadeusClient();

  try {
    const response = await client.shopping.flightDestinations.get({
      origin,
      maxPrice: options?.maxPrice,
      departureDate: options?.departureDate,
      duration: options?.duration,
    });

    return response.data.map((item: any) => ({
      origin,
      originName: AIRPORT_NAMES[origin] || origin,
      destination: item.destination,
      destinationName: AIRPORT_NAMES[item.destination] || item.destination,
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
      return searchInspiration(origin, options);
    }

    console.error(`❌ Error searching inspiration from ${origin}:`, error.message);
    return [];
  }
}

/**
 * Search and aggregate top destinations from multiple origins
 * Deduplicates by destination and keeps the cheapest price
 */
export async function searchTopDestinations(
  origins: string[],
  limit: number = 10,
  maxPrice?: number
): Promise<Inspiration[]> {
  const results: Inspiration[] = [];
  const delayMs = SEARCH_CONFIG.rateLimit.delayBetweenRequests;

  for (const origin of origins) {
    const originName = AIRPORT_NAMES[origin] || origin;
    console.log(`🌍 Discovering cheap destinations from: ${originName}`);

    const destinations = await searchInspiration(origin, { maxPrice });
    results.push(...destinations);

    // Rate limit delay
    await delay(delayMs);
  }

  // Deduplicate by destination, keeping the cheapest price
  const grouped = new Map<string, Inspiration>();
  for (const offer of results) {
    const key = offer.destination;
    if (!grouped.has(key) || grouped.get(key)!.price > offer.price) {
      grouped.set(key, offer);
    }
  }

  return Array.from(grouped.values())
    .sort((a, b) => a.price - b.price)
    .slice(0, limit);
}
