// src/config/destinations.ts

// Airport codes mapping for names (only active destinations)
export const AIRPORT_NAMES: Record<string, string> = {
  // Origins (Brazil)
  GRU: "São Paulo Guarulhos",

  // Italy (primary destinations)
  FCO: "Roma Fiumicino",
  MXP: "Milão Malpensa",
  VCE: "Veneza",
};

// Only GRU origin for international flights
export const ORIGINS = ["GRU"];

// Simplified to 3 main Italy airports
export const DESTINATIONS = {
  italy: ["FCO", "MXP", "VCE"],
};

export const ALL_DESTINATIONS = DESTINATIONS.italy;
