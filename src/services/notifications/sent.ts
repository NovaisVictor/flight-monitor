// src/services/notifications/sent.ts

interface FlightAlert {
  origin: string
  destination: string
  price: number
  departureDate: string
  returnDate?: string
  airline: string
  duration: string
  stops: number
}

export async function sendWhatsAppAlert(flight: FlightAlert): Promise<void> {
  const message = formatFlightMessage(flight)

  const response = await fetch('https://api.sent.dm/v1/messages/phone', {
    method: 'POST',
    headers: {
      'x-sender-id': process.env.X_SENDER_ID!,
      'x-api-key': process.env.X_API_KEY!,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      phoneNumber: process.env.ALERT_PHONE_NUMBER, // seu número
      message,
      channel: 'whatsapp',
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Sent.dm error: ${response.status} - ${error}`)
  }
}

function formatFlightMessage(flight: FlightAlert): string {
  const stops = flight.stops === 0 ? 'Direto' : `${flight.stops} parada(s)`

  return `✈️ *Alerta de Voo!*

🛫 ${flight.origin} → ${flight.destination}
📅 ${flight.departureDate}${flight.returnDate ? ` - ${flight.returnDate}` : ''}
💰 *R$ ${flight.price.toFixed(2)}*
⏱️ ${flight.duration}
🛩️ ${flight.airline} | ${stops}`
}

export { formatFlightMessage }
