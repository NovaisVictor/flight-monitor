import type { FlightOffer } from '../schemas/flight.schema'

export async function sendWhatsAppMessage(message: string): Promise<void> {
  const phone = process.env.CALLMEBOT_PHONE!
  const apiKey = process.env.CALLMEBOT_API_KEY!

  const url = `https://api.callmebot.com/whatsapp.php?phone=${phone}&text=${encodeURIComponent(message)}&apikey=${apiKey}`

  await fetch(url)
}

export function formatFlightAlert(flight: FlightOffer): string {
  const stops = flight.stops === 0 ? 'Direto' : `${flight.stops} parada(s)`
  return `✈️ *Alerta de Preço!*

🛫 ${flight.origin} → ${flight.destination}
📅 ${flight.departureDate}${flight.returnDate ? ` - ${flight.returnDate}` : ''}
💰 *R$ ${flight.price.toFixed(2)}*
🛩️ ${flight.airline} | ${stops}`
}
