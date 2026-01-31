// src/trigger/specific-search.ts

import { schedules } from "@trigger.dev/sdk/v3";
import { searchFlightOffers, delay } from "../services/amadeus";
import { SEARCH_CONFIG } from "../config/search";
import { AIRPORT_NAMES } from "../config/destinations";
import { latestCheapestResults } from "./cheapest-dates"; // ✨ Import cache
import type { FlightOffer } from "../schemas/flight.schema";

/**
 * Specific Flight Search Job
 * Runs every 12 hours, searches detailed flight info for top results from cheapest-dates
 * Uses cached results from cheapest-dates job instead of generating its own searches
 */
export const specificSearchJob = schedules.task({
  id: "specific-flight-search",
  cron: SEARCH_CONFIG.specific.cron,
  run: async () => {
    if (!SEARCH_CONFIG.specific.enabled) {
      console.log("⏸️  Specific search disabled");
      return { skipped: true };
    }

    const startTime = Date.now();
    const { topResults } = SEARCH_CONFIG.specific;

    console.log("🎯 SPECIFIC FLIGHT SEARCH (Detailed)");

    // Check if we have cached results from cheapest-dates
    if (latestCheapestResults.length === 0) {
      console.log("⚠️  No cached results from cheapest-dates");
      console.log("   Run cheapest-dates-search job first");
      return {
        skipped: true,
        reason: "no-cached-data",
        message: "Execute cheapest-dates-search first to populate cache",
      };
    }

    // Get top N results from cache
    const toSearch = latestCheapestResults.slice(0, topResults);
    console.log(`📋 Searching details for top ${toSearch.length} results from cache`);

    const detailedFlights: FlightOffer[] = [];

    for (const item of toSearch) {
      const destName = AIRPORT_NAMES[item.destination] || item.destination;
      console.log(`🔎 ${item.origin} → ${destName} | ${item.departureDate} - ${item.returnDate}`);

      try {
        const flights = await searchFlightOffers({
          origin: item.origin,
          destination: item.destination,
          departureDate: item.departureDate,
          returnDate: item.returnDate,
        });

        if (flights.length > 0) {
          const best = flights[0]!;
          console.log(
            `   ✅ R$ ${best.price.toFixed(2)} | ${best.airline} | ${best.outboundDuration} | ${best.stops} stop(s)`
          );
          detailedFlights.push(best);
        } else {
          console.log(`   ⚠️  No flights found`);
        }
      } catch (error: any) {
        console.error(`   ❌ Error: ${error.message}`);
      }

      await delay(SEARCH_CONFIG.rateLimit.delayBetweenRequests);
    }

    // Sort by price
    const sorted = detailedFlights.sort((a, b) => a.price - b.price);

    console.log("\n🏆 TOP DETAILED FLIGHTS:");
    sorted.forEach((f, i) => {
      const destName = AIRPORT_NAMES[f.destination] || f.destination;
      console.log(`   ${i + 1}. ${f.origin} → ${destName}`);
      console.log(`      💰 R$ ${f.price.toFixed(2)}`);
      console.log(`      📅 ${f.departureDate} → ${f.returnDate}`);
      console.log(
        `      ✈️  ${f.airline} | ${f.outboundDuration} | ${f.stops} stop(s)`
      );
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n⏱️  Duration: ${duration}s | Requests: ${toSearch.length}`);

    // TODO: Send notification if price < threshold

    return {
      flights: sorted.length,
      requests: toSearch.length,
      duration: `${duration}s`,
      top5: sorted.map((f) => ({
        route: `${f.origin}-${f.destination}`,
        price: f.price,
        date: `${f.departureDate} - ${f.returnDate}`,
        airline: f.airline,
        stops: f.stops,
      })),
    };
  },
});
