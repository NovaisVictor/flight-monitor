export const ORIGINS = ['GRU', 'CGH']

export const DESTINATIONS = {
  italy: ['FCO', 'MXP', 'VCE', 'NAP'],
  nearby: ['LIS', 'MAD', 'BCN', 'CDG', 'AMS']
}

export const ALL_DESTINATIONS = [
  ...DESTINATIONS.italy,
  ...DESTINATIONS.nearby
]
