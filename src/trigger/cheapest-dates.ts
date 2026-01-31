// src/trigger/cheapest-dates.ts

import { schedules } from "@trigger.dev/sdk/v3";
import { searchCheapestDatesMultiple } from "../services/amadeus";
import { SEARCH_CONFIG } from "../config/search";
import type { CheapestDate } from "../schemas/flight.schema";

// ✨ In-memory cache for cheapest results (consumed by specific-search)
export let latestCheapestResults: CheapestDate[] = [];

/**
 * Cheapest Dates Search Job
 * Runs every 6 hours, finds the cheapest dates for configured destinations
 * Caches top 10 results for specific-search to consume
 */
export const cheapestDatesJob = schedules.task({
  id: "cheapest-dates-search",
  cron: SEARCH_CONFIG.cheapestDates.cron,
  run: async () => {
    if (!SEARCH_CONFIG.cheapestDates.enabled) {
      console.log("⏸️  Cheapest dates search disabled");
      return { skipped: true };
    }

    const startTime = Date.now();
    const config = SEARCH_CONFIG.cheapestDates;

    console.log("📅 CHEAPEST DATES SEARCH");
    console.log(`📍 Origins: ${config.origins.join(", ")}`);
    console.log(`🎯 Destinations: ${config.destinations.join(", ")}`);
    console.log(`🔎 Searching for best travel dates...`);

    const results = await searchCheapestDatesMultiple(
      config.origins,
      config.destinations
    );

    // Cache top 10 results for specific-search
    latestCheapestResults = results.slice(0, 10);

    console.log(`\n🏆 TOP 10 CHEAPEST DATES:`);
    latestCheapestResults.forEach((r, i) => {
      console.log(`   ${i + 1}. ${r.originName} → ${r.destinationName}`);
      console.log(`      📅 ${r.departureDate} - ${r.returnDate}`);
      console.log(`      💰 R$ ${r.price.toFixed(2)}`);
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    const requestCount = config.origins.length * config.destinations.length;
    console.log(`\n⏱️  Duration: ${duration}s | Requests: ${requestCount}`);
    console.log(`💾 Cached ${latestCheapestResults.length} results for specific-search`);

    // TODO: Send notification

    return {
      totalResults: results.length,
      cached: latestCheapestResults.length,
      requests: requestCount,
      duration: `${duration}s`,
      top10: latestCheapestResults.map((r) => ({
        route: `${r.origin}-${r.destination}`,
        dates: `${r.departureDate} - ${r.returnDate}`,
        price: r.price,
      })),
    };
  },
});
