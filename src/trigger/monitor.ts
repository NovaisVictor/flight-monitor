// src/trigger/monitor.ts
import { schedules } from "@trigger.dev/sdk/v3"
import { searchFlights } from "../services/amadeus"
import { ORIGINS, ALL_DESTINATIONS } from "../config/destinations"
import { SEARCH_CONFIG, generateDepartureDates, calculateReturnDate } from "../config/search"
import type { FlightOffer } from "../schemas/flight.schema"

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const flightMonitorJob = schedules.task({
  id: "flight-monitor",
  cron: "0 */3 * * *",
  run: async () => {
    const startTime = Date.now()
    const departureDates = generateDepartureDates()

    console.log("🔍 Iniciando monitoramento de voos...")
    console.log(`📍 Origens: ${ORIGINS.join(", ")}`)
    console.log(`🎯 Destinos: ${ALL_DESTINATIONS.join(", ")}`)
    console.log(`📅 Datas de partida: ${departureDates.join(", ")}`)
    console.log(`⏳ Durações: ${SEARCH_CONFIG.tripDurations.join(", ")} dias`)

    const flights: FlightOffer[] = []
    let requestCount = 0
    const totalRequests = ORIGINS.length * ALL_DESTINATIONS.length * departureDates.length * SEARCH_CONFIG.tripDurations.length

    for (const origin of ORIGINS) {
      for (const destination of ALL_DESTINATIONS) {
        for (const departureDate of departureDates) {
          for (const duration of SEARCH_CONFIG.tripDurations) {
            const returnDate = calculateReturnDate(departureDate, duration)
            requestCount++

            try {
              console.log(`🔎 [${requestCount}/${totalRequests}] ${origin} → ${destination} | ${departureDate} - ${returnDate}`)
              const results = await searchFlights(origin, destination, departureDate, returnDate)

              if (results.length > 0) {
                console.log(`   ✅ ${results.length} voos, melhor R$ ${results[0]?.price.toFixed(2)}`)
                flights.push(...results)
              } else {
                console.log(`   ⚠️ Nenhum voo`)
              }
            } catch (error: any) {
              console.error(`   ❌ Erro: ${error?.description?.[0]?.title || error}`)
            }

            await delay(500)
          }
        }
      }
    }

    console.log(`\n📊 Total de voos encontrados: ${flights.length}`)

    if (flights.length > 0) {
      const bestFlight = flights.reduce((min, f) =>
        f.price < min.price ? f : min
      )

      console.log(`\n🏆 MELHOR PREÇO ENCONTRADO:`)
      console.log(`   🛫 Rota: ${bestFlight.origin} → ${bestFlight.destination}`)
      console.log(`   💰 Preço: R$ ${bestFlight.price.toFixed(2)}`)
      console.log(`   📅 Ida: ${bestFlight.departureDate}`)
      console.log(`   📅 Volta: ${bestFlight.returnDate}`)
      console.log(`   ⏱️ Duração: ${bestFlight.duration}`)
      console.log(`   ✈️ Cia: ${bestFlight.airline}`)
      console.log(`   🔄 Paradas: ${bestFlight.stops === 0 ? 'Direto' : `${bestFlight.stops} parada(s)`}`)
    } else {
      console.log("⚠️ Nenhum voo encontrado")
    }

    const executionTime = ((Date.now() - startTime) / 1000).toFixed(1)
    console.log(`\n⏱️ Tempo total: ${executionTime}s`)

    return {
      checkedFlights: flights.length,
      requestsMade: requestCount,
      duration: `${executionTime}s`
    }
  }
})
