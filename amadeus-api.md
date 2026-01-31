# Amadeus Self-Service APIs - Guia de Busca de Voos

## Visão Geral

A Amadeus oferece várias APIs complementares para diferentes casos de uso. A ideia é combinar elas de forma inteligente para economizar requisições e obter resultados mais relevantes.

---

## APIs Disponíveis

### 1. Flight Offers Search (a que usamos hoje)

**Endpoint**: `GET /v2/shopping/flight-offers`

**O que faz**: Busca voos para uma rota e data específica.

**Quando usar**: Quando você já sabe origem, destino e data.

**Limitação**: Uma data por requisição.

```typescript
// Exemplo atual
GET /v2/shopping/flight-offers?
  originLocationCode=GRU&
  destinationLocationCode=FCO&
  departureDate=2026-06-15&
  returnDate=2026-06-22&
  adults=1
```

---

### 2. Flight Inspiration Search ⭐

**Endpoint**: `GET /v1/shopping/flight-destinations`

**O que faz**: Dado uma origem, retorna os **destinos mais baratos** disponíveis.

**Quando usar**: "Quero viajar de São Paulo, para onde é mais barato?"

**Vantagem**: Uma requisição retorna múltiplos destinos com preços.

```bash
GET /v1/shopping/flight-destinations?
  origin=GRU&
  maxPrice=3000
```

**Resposta exemplo**:

```json
{
  "data": [
    { "destination": "LIS", "price": { "total": "1850.00" } },
    { "destination": "MAD", "price": { "total": "2100.00" } },
    { "destination": "FCO", "price": { "total": "2350.00" } }
  ]
}
```

**Ideal para**: Descobrir destinos baratos sem saber para onde ir.

---

### 3. Flight Cheapest Date Search ⭐⭐

**Endpoint**: `GET /v1/shopping/flight-dates`

**O que faz**: Dado origem e destino, retorna as **datas mais baratas** para viajar.

**Quando usar**: "Quero ir para Roma, qual o dia mais barato?"

**Vantagem**: Uma requisição retorna preços de múltiplas datas.

```bash
GET /v1/shopping/flight-dates?
  origin=GRU&
  destination=FCO
```

**Resposta exemplo**:

```json
{
  "data": [
    {
      "departureDate": "2026-06-03",
      "returnDate": "2026-06-10",
      "price": { "total": "2150.00" }
    },
    {
      "departureDate": "2026-06-10",
      "returnDate": "2026-06-17",
      "price": { "total": "2280.00" }
    },
    {
      "departureDate": "2026-06-15",
      "returnDate": "2026-06-22",
      "price": { "total": "2450.00" }
    }
  ]
}
```

**Ideal para**: Encontrar a data mais barata para uma rota específica.

---

### 4. Flight Availabilities Search

**Endpoint**: `POST /v1/shopping/availability/flight-availabilities`

**O que faz**: Verifica disponibilidade real de assentos em tempo real.

**Quando usar**: Confirmar se um voo realmente tem lugar antes de mostrar ao usuário.

**Observação**: Mais lenta e cara, usar só quando necessário.

---

### 5. Airport & City Search

**Endpoint**: `GET /v1/reference-data/locations`

**O que faz**: Busca códigos IATA de aeroportos e cidades.

**Quando usar**: Converter "São Paulo" → "GRU", "CGH".

```bash
GET /v1/reference-data/locations?
  keyword=roma&
  subType=AIRPORT
```

---

## Estratégia Inteligente de Busca

### Abordagem Atual (Ineficiente)

```
Para cada origem (2):
  Para cada destino (9):
    Para cada data (5):
      → Flight Offers Search

Total: 2 × 9 × 5 = 90 requisições 😰
```

### Abordagem Otimizada

#### Estratégia 1: Descoberta + Detalhe

```
1. Flight Inspiration Search (1 req por origem)
   → Descobre destinos mais baratos

2. Flight Cheapest Date Search (1 req por rota interessante)
   → Descobre datas mais baratas

3. Flight Offers Search (1 req final)
   → Busca detalhes do melhor voo

Total: 2 + 4 + 1 = ~7 requisições 🎉
```

#### Estratégia 2: Datas Baratas por Destino

```
1. Para cada destino desejado:
   → Flight Cheapest Date Search

2. Pega o top 3 mais baratos
   → Flight Offers Search para detalhes

Total: 9 + 3 = 12 requisições ✅
```

#### Estratégia 3: Híbrida (Recomendada)

```
1. Flight Inspiration Search (origem=GRU)
   → Lista destinos baratos na Europa
   → Filtra só Itália e países próximos

2. Flight Cheapest Date Search (top 5 destinos)
   → Datas mais baratas para cada

3. Flight Offers Search (top 3 ofertas)
   → Detalhes completos para alertar

Total: 1 + 5 + 3 = 9 requisições 🏆
```

---

## Comparativo de APIs

| API                  | Requisições     | Retorno            | Melhor para      |
| -------------------- | --------------- | ------------------ | ---------------- |
| Flight Offers Search | 1 por data/rota | Voos detalhados    | Busca específica |
| Flight Inspiration   | 1 por origem    | Múltiplos destinos | "Para onde ir?"  |
| Flight Cheapest Date | 1 por rota      | Múltiplas datas    | "Quando ir?"     |

---

## Implementação Sugerida

### Fluxo do Monitor Otimizado

```typescript
async function smartFlightSearch() {
  const results = [];

  // Etapa 1: Descobrir destinos baratos (2 reqs)
  for (const origin of ["GRU", "CGH"]) {
    const destinations = await flightInspiration(origin, {
      maxPrice: 4000,
      // Filtra Europa
    });

    // Etapa 2: Para cada destino interessante, buscar datas baratas
    for (const dest of destinations.slice(0, 5)) {
      const cheapestDates = await flightCheapestDate(origin, dest.iataCode);
      results.push(...cheapestDates);
      await delay(100); // Respeitar rate limit
    }
  }

  // Etapa 3: Ordenar e pegar top 5
  const top5 = results.sort((a, b) => a.price - b.price).slice(0, 5);

  // Etapa 4: Buscar detalhes completos dos top 5
  const detailed = await Promise.all(
    top5.map((offer) =>
      flightOffersSearch(offer.origin, offer.destination, offer.date),
    ),
  );

  return detailed;
}
```

### Novo Service

```typescript
// src/services/amadeus.ts

// API 1: Destinos mais baratos
export async function flightInspiration(
  origin: string,
  options?: { maxPrice?: number },
): Promise<DestinationOffer[]> {
  const response = await getClient().shopping.flightDestinations.get({
    origin,
    maxPrice: options?.maxPrice,
  });
  return response.data;
}

// API 2: Datas mais baratas
export async function flightCheapestDate(
  origin: string,
  destination: string,
): Promise<DateOffer[]> {
  const response = await getClient().shopping.flightDates.get({
    origin,
    destination,
  });
  return response.data;
}

// API 3: Busca detalhada (já temos)
export async function flightOffersSearch(
  origin: string,
  destination: string,
  departureDate: string,
  returnDate?: string,
): Promise<FlightOffer[]> {
  // ... implementação atual
}
```

---

## Economia de Requisições

| Cenário                | Abordagem Atual | Abordagem Otimizada |
| ---------------------- | --------------- | ------------------- |
| Monitoramento 1x       | 90 reqs         | ~10 reqs            |
| Monitoramento/dia (8x) | 720 reqs        | ~80 reqs            |
| Monitoramento/mês      | 21.600 reqs     | ~2.400 reqs         |

**Redução**: ~90% menos requisições 🎉

---

## Limitações das APIs de Inspiração

⚠️ **Importante**: As APIs `Flight Inspiration` e `Flight Cheapest Date` usam dados **pré-calculados/cacheados**, não são em tempo real.

**Implicações**:

- Preços podem estar levemente desatualizados
- Nem todas as rotas têm dados disponíveis
- Melhor para descoberta, não para preço final

**Solução**: Usar para descoberta e depois confirmar com `Flight Offers Search`.

---

## Recomendação Final

### Para o Flight Monitor

1. **Manter `Flight Offers Search`** como fonte principal de dados precisos

2. **Adicionar `Flight Cheapest Date`** para:
   - Reduzir requisições drasticamente
   - Encontrar automaticamente as melhores datas
   - Não precisar definir datas manualmente

3. **Considerar `Flight Inspiration`** se quiser:
   - Descobrir destinos que não pensou
   - Alertar "Ei, Lisboa está barata hoje!"

### Próximo Passo

Implementar `Flight Cheapest Date Search` para substituir o loop de datas atual. Isso reduz de 90 para ~20 requisições mantendo a mesma cobertura.

Quer que eu implemente essa otimização?
