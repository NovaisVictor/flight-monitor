// src/config/search.ts
export const SEARCH_CONFIG = {
  departureStart: "2026-06-01",
  departureEnd: "2026-06-30",
  departureSampleInterval: 7,
  tripDurations: [7],
}

export function generateDepartureDates(): string[] {
  const dates: string[] = []
  const start = new Date(SEARCH_CONFIG.departureStart)
  const end = new Date(SEARCH_CONFIG.departureEnd)

  const current = new Date(start)
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0] as string)
    current.setDate(current.getDate() + SEARCH_CONFIG.departureSampleInterval)
  }

  return dates
}

export function calculateReturnDate(departureDate: string, duration: number): string {
  const date = new Date(departureDate)
  date.setDate(date.getDate() + duration)
  return date.toISOString().split('T')[0] as string
}
