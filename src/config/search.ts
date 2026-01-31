// src/config/search.ts

export const SEARCH_CONFIG = {
  // ===== MELHORES DATAS (Primary Search) =====
  cheapestDates: {
    enabled: true,
    origins: ["GRU"],
    destinations: ["FCO", "MXP", "VCE"], // Only Italy

    // Cron: a cada 6 horas
    cron: "0 */6 * * *",
  },

  // ===== BUSCA ESPECÍFICA (Uses cheapest results) =====
  specific: {
    enabled: true,
    topResults: 5, // Query top 5 results from cheapestDates

    // Cron: a cada 12 horas (changed from 3h)
    cron: "0 */12 * * *",
    // No longer defines origins/destinations/dates
  },

  // ===== DESCOBERTA =====
  inspiration: {
    enabled: true,
    origins: ["GRU"],
    maxPrice: 4000,
    limit: 10,

    // Cron: diário à meia-noite (changed from 12h)
    cron: "0 0 * * *",
  },

  // ===== NOTIFICAÇÕES =====
  notifications: {
    // Só notificar se preço abaixo de:
    priceThreshold: 3500,

    // Quantos resultados enviar
    topResults: 5,
  },

  // ===== RATE LIMIT =====
  rateLimit: {
    delayBetweenRequests: 150, // ms (test: 150ms, prod: 25ms)
    maxRequestsPerSecond: 10, // test: 10, prod: 40
  },
};

// Legacy helper functions for backward compatibility
export function generateDepartureDates(): string[] {
  const dates: string[] = [];
  const start = new Date(SEARCH_CONFIG.specific.dateFrom);
  const end = new Date(SEARCH_CONFIG.specific.dateTo);

  const current = new Date(start);
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0] as string);
    current.setDate(current.getDate() + 7); // Sample every 7 days
  }

  return dates;
}

export function calculateReturnDate(departureDate: string, duration: number): string {
  const date = new Date(departureDate);
  date.setDate(date.getDate() + duration);
  return date.toISOString().split('T')[0] as string;
}
