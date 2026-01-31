// src/services/amadeus/client.ts

import Amadeus from "amadeus";

let client: Amadeus | null = null;

/**
 * Get the Amadeus API client singleton
 */
export function getAmadeusClient(): Amadeus {
  if (!client) {
    const clientId = process.env.AMADEUS_CLIENT_ID;
    const clientSecret = process.env.AMADEUS_CLIENT_SECRET;
    const env = process.env.AMADEUS_ENV || "test";

    if (!clientId || !clientSecret) {
      throw new Error(
        "Missing Amadeus credentials: AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET must be set"
      );
    }

    client = new Amadeus({
      clientId,
      clientSecret,
      hostname: env === "production" ? "production" : "test",
    });

    console.log(`✅ Amadeus client initialized (${env} environment)`);
  }

  return client;
}

/**
 * Delay utility for rate limiting
 */
export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
