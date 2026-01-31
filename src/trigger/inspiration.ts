// src/trigger/inspiration.ts

import { schedules } from "@trigger.dev/sdk/v3";
import { searchTopDestinations } from "../services/amadeus";
import { SEARCH_CONFIG } from "../config/search";
import { AIRPORT_NAMES } from "../config/destinations";

/**
 * Inspiration Search Job
 * Runs daily at midnight, discovers the top 10 cheapest destinations
 */
export const inspirationJob = schedules.task({
  id: "inspiration-search",
  cron: SEARCH_CONFIG.inspiration.cron,
  run: async () => {
    if (!SEARCH_CONFIG.inspiration.enabled) {
      console.log("⏸️  Inspiration search disabled");
      return { skipped: true };
    }

    const startTime = Date.now();
    const config = SEARCH_CONFIG.inspiration;

    console.log("🌍 DESTINATION DISCOVERY");
    console.log(`📍 Origins: ${config.origins.join(", ")}`);
    console.log(`💰 Max price: R$ ${config.maxPrice}`);
    console.log(`🔎 Searching for inspiration destinations...`);

    const results = await searchTopDestinations(
      config.origins,
      config.limit,
      config.maxPrice
    );

    console.log(`\n🏆 TOP ${config.limit} CHEAPEST DESTINATIONS:`);
    results.forEach((r, i) => {
      const name = AIRPORT_NAMES[r.destination] || r.destination;
      console.log(`   ${i + 1}. ${name} (${r.destination})`);
      console.log(`      📅 ${r.departureDate} - ${r.returnDate}`);
      console.log(`      💰 R$ ${r.price.toFixed(2)}`);
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    const requestCount = config.origins.length;
    console.log(`\n⏱️  Duration: ${duration}s | Requests: ${requestCount}`);

    // TODO: Send notification

    return {
      totalResults: results.length,
      requests: requestCount,
      duration: `${duration}s`,
      destinations: results.map((r) => ({
        destination: r.destination,
        name: AIRPORT_NAMES[r.destination] || r.destination,
        price: r.price,
        dates: `${r.departureDate} - ${r.returnDate}`,
      })),
    };
  },
});
