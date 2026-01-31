# Plano de Otimização - Redução de Requisições

## Resumo da Mudança

| Métrica | Antes  | Depois | Redução |
| ------- | ------ | ------ | ------- |
| Req/dia | 742    | ~50    | **93%** |
| Req/mês | 22.260 | ~1.500 | **93%** |

---

## Mudanças Propostas

### 1. Remover Destinos "Nearby"

**Antes:**

```typescript
destinations: {
  italy: ['FCO', 'MXP', 'VCE', 'NAP', 'FLR'],
  nearby: ['LIS', 'OPO', 'MAD', 'BCN', 'CDG', 'ORY', 'AMS']
}
```

**Depois:**

```typescript
destinations: {
  italy: ["FCO", "MXP", "VCE"]; // Roma, Milão, Veneza (principais)
}
```

**Arquivo:** `src/config/destinations.ts`

---

### 2. Simplificar Origens

**Antes:**

```typescript
origins: ["GRU", "CGH"];
```

**Depois:**

```typescript
origins: ["GRU"]; // CGH não tem voos internacionais diretos para Europa
```

**Arquivo:** `src/config/search.ts`

---

### 3. Nova Estratégia de Busca (Híbrida)

#### Fluxo Antigo

```
Specific Search (3h) → 90 req/execução → 720 req/dia
Cheapest Dates (6h)  → 5 req/execução  → 20 req/dia
Inspiration (12h)    → 1 req/execução  → 2 req/dia
```

#### Fluxo Novo

```
┌─────────────────────────────────────────────────────────────┐
│  ETAPA 1: Cheapest Dates (a cada 6h)                        │
│  ─────────────────────────────────────────                  │
│  • Busca datas mais baratas para cada destino               │
│  • GRU → FCO, MXP, VCE                                      │
│  • 3 requisições por execução                               │
│  • Salva top 5 combinações em memória/cache                 │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  ETAPA 2: Specific Search (a cada 12h)                      │
│  ─────────────────────────────────────────                  │
│  • Busca detalhes APENAS dos top 5 de Cheapest Dates        │
│  • 5 requisições por execução                               │
│  • Retorna info completa (segmentos, cias, horários)        │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  ETAPA 3: Inspiration (a cada 24h)                          │
│  ─────────────────────────────────────────                  │
│  • Descoberta de destinos baratos (mantém)                  │
│  • 1 requisição por execução                                │
│  • Apenas informativo                                       │
└─────────────────────────────────────────────────────────────┘
```

---

### 4. Nova Configuração

```typescript
// src/config/search.ts

export const SEARCH_CONFIG = {
  // ===== MELHORES DATAS (Principal) =====
  cheapestDates: {
    enabled: true,
    origins: ["GRU"],
    destinations: ["FCO", "MXP", "VCE"], // Só Itália
    cron: "0 */6 * * *", // A cada 6 horas
  },

  // ===== BUSCA DETALHADA (Baseada em Cheapest Dates) =====
  specific: {
    enabled: true,
    // NÃO define origens/destinos/datas
    // Usa os top 5 resultados de cheapestDates
    topResults: 5,
    cron: "0 */12 * * *", // A cada 12 horas
  },

  // ===== DESCOBERTA (Informativo) =====
  inspiration: {
    enabled: true,
    origins: ["GRU"],
    maxPrice: 4000,
    limit: 10,
    cron: "0 0 * * *", // 1x por dia (meia-noite)
  },

  // ===== NOTIFICAÇÕES =====
  notifications: {
    priceThreshold: 3500,
    topResults: 5,
  },

  // ===== RATE LIMIT =====
  rateLimit: {
    delayBetweenRequests: 150,
  },
};
```

---

### 5. Novo Cálculo de Requisições

#### Por Execução

| Job            | Requisições               |
| -------------- | ------------------------- |
| Cheapest Dates | 3 (1 origem × 3 destinos) |
| Specific       | 5 (top 5 de cheapest)     |
| Inspiration    | 1                         |

#### Por Dia

| Job            | Execuções      | Req/dia |
| -------------- | -------------- | ------- |
| Cheapest Dates | 4 (a cada 6h)  | 12      |
| Specific       | 2 (a cada 12h) | 10      |
| Inspiration    | 1 (1x/dia)     | 1       |
| **Total**      |                | **23**  |

#### Por Mês

```
23 req/dia × 30 dias = 690 req/mês
```

**Resultado: Bem dentro do plano gratuito!**

---

## Arquivos a Modificar

### 1. `src/config/destinations.ts`

```typescript
// REMOVER nearby, simplificar

export const ORIGINS = ["GRU"];

export const DESTINATIONS = {
  italy: ["FCO", "MXP", "VCE"], // Roma, Milão, Veneza
};

export const ALL_DESTINATIONS = DESTINATIONS.italy;

export const AIRPORT_NAMES: Record<string, string> = {
  GRU: "São Paulo Guarulhos",
  FCO: "Roma Fiumicino",
  MXP: "Milão Malpensa",
  VCE: "Veneza",
};
```

### 2. `src/config/search.ts`

```typescript
// Simplificar configuração

export const SEARCH_CONFIG = {
  cheapestDates: {
    enabled: true,
    origins: ["GRU"],
    destinations: ["FCO", "MXP", "VCE"],
    cron: "0 */6 * * *",
  },

  specific: {
    enabled: true,
    topResults: 5, // Busca detalhes dos top 5 de cheapestDates
    cron: "0 */12 * * *",
  },

  inspiration: {
    enabled: true,
    origins: ["GRU"],
    maxPrice: 4000,
    limit: 10,
    cron: "0 0 * * *",
  },

  notifications: {
    priceThreshold: 3500,
    topResults: 5,
  },

  rateLimit: {
    delayBetweenRequests: 150,
  },
};
```

### 3. `src/trigger/cheapest-dates.ts`

```typescript
// Adicionar: salvar resultados para specific-search usar

import { schedules } from "@trigger.dev/sdk/v3";
import { searchCheapestDates, delay } from "../services/amadeus";
import { SEARCH_CONFIG } from "../config/search";
import { AIRPORT_NAMES } from "../config/destinations";

// Cache simples em memória (v2: usar banco de dados)
export let latestCheapestResults: CheapestDateOffer[] = [];

export const cheapestDatesJob = schedules.task({
  id: "cheapest-dates-search",
  cron: SEARCH_CONFIG.cheapestDates.cron,
  run: async () => {
    if (!SEARCH_CONFIG.cheapestDates.enabled) {
      return { skipped: true };
    }

    const startTime = Date.now();
    const { origins, destinations } = SEARCH_CONFIG.cheapestDates;

    console.log("📅 BUSCA DE MELHORES DATAS");
    console.log(`📍 Origem: ${origins.join(", ")}`);
    console.log(`🎯 Destinos: ${destinations.join(", ")}`);

    const results: CheapestDateOffer[] = [];

    for (const origin of origins) {
      for (const destination of destinations) {
        console.log(`🔎 ${origin} → ${destination}`);

        try {
          const dates = await searchCheapestDates(origin, destination);

          if (dates.length > 0) {
            console.log(
              `   ✅ ${dates.length} datas, melhor: R$ ${dates[0].price.toFixed(2)}`,
            );
            results.push(...dates);
          } else {
            console.log(`   ⚠️ Sem dados`);
          }
        } catch (error) {
          console.error(`   ❌ Erro:`, error);
        }

        await delay(150);
      }
    }

    // Ordena e salva top 10 para specific-search usar
    const sorted = results.sort((a, b) => a.price - b.price);
    latestCheapestResults = sorted.slice(0, 10);

    // Log top 5
    console.log("\n🏆 TOP 5 DATAS MAIS BARATAS:");
    sorted.slice(0, 5).forEach((r, i) => {
      const destName = AIRPORT_NAMES[r.destination] || r.destination;
      console.log(`   ${i + 1}. ${destName}: R$ ${r.price.toFixed(2)}`);
      console.log(`      📅 ${r.departureDate} → ${r.returnDate}`);
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n⏱️ Tempo: ${duration}s`);

    return {
      totalResults: results.length,
      top5: sorted.slice(0, 5),
      duration: `${duration}s`,
    };
  },
});
```

### 4. `src/trigger/specific-search.ts`

```typescript
// Refatorar: usar resultados de cheapest-dates

import { schedules } from "@trigger.dev/sdk/v3";
import { searchFlightOffers, delay } from "../services/amadeus";
import { SEARCH_CONFIG } from "../config/search";
import { AIRPORT_NAMES } from "../config/destinations";
import { latestCheapestResults } from "./cheapest-dates";

export const specificSearchJob = schedules.task({
  id: "specific-flight-search",
  cron: SEARCH_CONFIG.specific.cron,
  run: async () => {
    if (!SEARCH_CONFIG.specific.enabled) {
      return { skipped: true };
    }

    const startTime = Date.now();
    const { topResults } = SEARCH_CONFIG.specific;

    console.log("🎯 BUSCA DETALHADA");

    // Usa os resultados de cheapest-dates
    if (latestCheapestResults.length === 0) {
      console.log("⚠️ Nenhum resultado de cheapest-dates disponível");
      console.log("   Execute cheapest-dates-search primeiro");
      return { skipped: true, reason: "no-cheapest-data" };
    }

    const toSearch = latestCheapestResults.slice(0, topResults);
    console.log(`📋 Buscando detalhes de ${toSearch.length} voos`);

    const detailedFlights = [];

    for (const item of toSearch) {
      const destName = AIRPORT_NAMES[item.destination] || item.destination;
      console.log(`🔎 ${item.origin} → ${destName} | ${item.departureDate}`);

      try {
        const flights = await searchFlightOffers({
          origin: item.origin,
          destination: item.destination,
          departureDate: item.departureDate,
          returnDate: item.returnDate,
        });

        if (flights.length > 0) {
          const best = flights[0];
          console.log(
            `   ✅ R$ ${best.price.toFixed(2)} | ${best.airline} | ${best.stops} parada(s)`,
          );
          detailedFlights.push(best);
        }
      } catch (error) {
        console.error(`   ❌ Erro:`, error);
      }

      await delay(150);
    }

    // Ordena por preço
    const sorted = detailedFlights.sort((a, b) => a.price - b.price);

    console.log("\n🏆 TOP VOOS DETALHADOS:");
    sorted.forEach((f, i) => {
      const destName = AIRPORT_NAMES[f.destination] || f.destination;
      console.log(`   ${i + 1}. ${f.origin} → ${destName}`);
      console.log(`      💰 R$ ${f.price.toFixed(2)}`);
      console.log(`      📅 ${f.departureDate} → ${f.returnDate}`);
      console.log(
        `      ✈️ ${f.airline} | ${f.outboundDuration} | ${f.stops} parada(s)`,
      );
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n⏱️ Tempo: ${duration}s`);

    // TODO: Enviar notificação se preço < threshold

    return {
      flights: sorted,
      duration: `${duration}s`,
    };
  },
});
```

### 5. `src/trigger/inspiration.ts`

```typescript
// Apenas ajustar cron para 1x/dia

cron: '0 0 * * *',  // Meia-noite
```

---

## Checklist de Implementação

### Fase 1: Configuração

- [ ] Atualizar `src/config/destinations.ts`
- [ ] Atualizar `src/config/search.ts`

### Fase 2: Jobs

- [ ] Refatorar `src/trigger/cheapest-dates.ts`
- [ ] Refatorar `src/trigger/specific-search.ts`
- [ ] Ajustar cron em `src/trigger/inspiration.ts`

### Fase 3: Limpeza

- [ ] Remover código não utilizado
- [ ] Atualizar `IMPLEMENTATION_SUMMARY.md`

### Fase 4: Teste

- [ ] Testar `cheapest-dates-search` manualmente
- [ ] Testar `specific-flight-search` manualmente
- [ ] Verificar que specific usa dados de cheapest

---

## Comparativo Final

| Métrica        | Antes             | Depois            |
| -------------- | ----------------- | ----------------- |
| Origens        | 2                 | 1                 |
| Destinos       | 12                | 3                 |
| Req/dia        | 742               | 23                |
| Req/mês        | 22.260            | 690               |
| Custo estimado | Pode exceder free | **100% gratuito** |

**Redução total: 97% menos requisições**

---

## Limitação Conhecida

O cache `latestCheapestResults` está em memória. Se o worker reiniciar entre execuções, o specific-search não terá dados.

**Soluções (v2):**

1. Banco de dados (Turso/SQLite)
2. Redis/Upstash
3. Trigger.dev metadata

Por enquanto, se specific-search não tiver dados, ele apenas loga e retorna `skipped`.
