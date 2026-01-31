# Flight Monitor - Migração para Kiwi Tequila API

## Visão Geral do Projeto

### Objetivo

Monitorar preços de voos de São Paulo para Itália e países próximos na Europa, com alertas automáticos quando encontrar boas ofertas.

### Stack Atual

- **Runtime**: Bun
- **Framework**: Elysia (com OpenAPI/Zod)
- **Jobs**: Trigger.dev (cron a cada 3h)
- **API de Voos**: Amadeus (ambiente test - dados fictícios)
- **Notificações**: WhatsApp (CallMeBot) - pendente

---

## Por que migrar?

| Aspecto        | Amadeus Test        | Kiwi Tequila    |
| -------------- | ------------------- | --------------- |
| Dados          | Fictícios           | **Reais**       |
| Preços         | Simulados           | **Atualizados** |
| Busca flexível | Limitada            | **Avançada**    |
| Range de datas | ❌ Uma data por vez | ✅ Nativo       |
| "Fly anywhere" | ❌                  | ✅              |
| Rate limit     | Restritivo          | Generoso        |

---

## Funcionalidades Desejadas

### Busca Inteligente

- [x] Múltiplas origens (GRU, CGH)
- [x] Múltiplos destinos (Itália + países próximos)
- [ ] **Range de datas de partida** (ex: qualquer dia em junho)
- [ ] **Duração flexível** (ex: 5 a 10 dias)
- [ ] **Descoberta de destinos** (Europa mais barata)
- [ ] Filtro por número de paradas
- [ ] Filtro por companhia aérea

### Alertas

- [ ] Notificação quando preço < threshold
- [ ] Top 5 melhores preços
- [ ] Alerta de queda de preço (comparado com histórico)

### Histórico

- [ ] Persistir preços em banco de dados
- [ ] Comparar tendências ao longo do tempo
- [ ] Dashboard para visualização

---

## Kiwi Tequila API

### Obter Acesso

1. Acesse: https://tequila.kiwi.com/
2. Clique em "Get started" ou "Sign up"
3. Crie uma conta (gratuito)
4. Acesse o portal e crie uma "Solution"
5. Obtenha sua **API Key**

### Endpoints Relevantes

#### 1. Search (Busca de Voos)

```
GET https://api.tequila.kiwi.com/v2/search
```

**Parâmetros principais:**
| Param | Descrição | Exemplo |
|-------|-----------|---------|
| `fly_from` | Origem (IATA ou área) | `GRU` ou `BR` |
| `fly_to` | Destino (IATA ou área) | `IT` (toda Itália) |
| `date_from` | Data início partida | `01/06/2026` |
| `date_to` | Data fim partida | `30/06/2026` |
| `nights_in_dst_from` | Mínimo de noites | `5` |
| `nights_in_dst_to` | Máximo de noites | `10` |
| `flight_type` | Tipo | `round` (ida e volta) |
| `adults` | Passageiros | `1` |
| `curr` | Moeda | `BRL` |
| `locale` | Idioma | `pt` |
| `max_stopovers` | Máx. paradas | `1` |
| `limit` | Resultados | `20` |
| `sort` | Ordenação | `price` |

#### 2. Locations (Buscar códigos IATA)

```
GET https://api.tequila.kiwi.com/locations/query
```

### Exemplo de Requisição

```bash
curl "https://api.tequila.kiwi.com/v2/search?\
fly_from=GRU&\
fly_to=IT&\
date_from=01/06/2026&\
date_to=30/06/2026&\
nights_in_dst_from=5&\
nights_in_dst_to=10&\
flight_type=round&\
adults=1&\
curr=BRL&\
max_stopovers=1&\
limit=10&\
sort=price" \
-H "apikey: SUA_API_KEY"
```

### Exemplo de Resposta

```json
{
  "data": [
    {
      "id": "unique_id",
      "price": 2450,
      "currency": "BRL",
      "flyFrom": "GRU",
      "flyTo": "FCO",
      "cityFrom": "São Paulo",
      "cityTo": "Roma",
      "countryTo": {
        "code": "IT",
        "name": "Itália"
      },
      "local_departure": "2026-06-15T22:30:00.000Z",
      "local_arrival": "2026-06-16T14:45:00.000Z",
      "utc_departure": "2026-06-16T01:30:00.000Z",
      "utc_arrival": "2026-06-16T13:45:00.000Z",
      "duration": {
        "departure": 43200,
        "return": 45000,
        "total": 88200
      },
      "fly_duration": "12h 15m",
      "return_duration": "12h 30m",
      "airlines": ["LA", "IB"],
      "route": [
        {
          "flyFrom": "GRU",
          "flyTo": "MAD",
          "airline": "IB",
          "flight_no": 6824
        },
        {
          "flyFrom": "MAD",
          "flyTo": "FCO",
          "airline": "IB",
          "flight_no": 3250
        }
      ],
      "booking_token": "token_para_booking",
      "deep_link": "https://kiwi.com/...",
      "nights_in_dest": 7,
      "stopovers": 1
    }
  ],
  "search_id": "abc123",
  "_results": 150
}
```

---

## Plano de Migração

### Fase 1: Setup Inicial

- [ ] Criar conta no Kiwi Tequila
- [ ] Obter API Key
- [ ] Adicionar `KIWI_API_KEY` no `.env`

### Fase 2: Implementar Novo Service

- [ ] Criar `src/services/kiwi.ts`
- [ ] Implementar função `searchFlights()` com novos parâmetros
- [ ] Criar types para resposta da Kiwi

### Fase 3: Atualizar Configuração

- [ ] Atualizar `src/config/search.ts` com novos parâmetros:
  - `dateFrom` / `dateTo` (range de partida)
  - `nightsMin` / `nightsMax` (duração flexível)
  - `maxStopovers`
- [ ] Adicionar suporte a busca por país/região (ex: `IT` para toda Itália)

### Fase 4: Atualizar Monitor

- [ ] Adaptar `src/trigger/monitor.ts` para usar Kiwi
- [ ] Simplificar lógica (1 requisição ao invés de 90)
- [ ] Melhorar logs com novos dados

### Fase 5: Notificações

- [ ] Configurar Telegram ou CallMeBot
- [ ] Implementar threshold de preço
- [ ] Enviar top 5 ofertas

### Fase 6: Melhorias Futuras

- [ ] Persistir histórico em banco
- [ ] Dashboard com Elysia + frontend
- [ ] Alertas de variação de preço

---

## Nova Estrutura de Configuração

```typescript
// src/config/search.ts
export const SEARCH_CONFIG = {
  origins: ["GRU", "CGH"],

  destinations: [
    "IT", // Toda Itália
    "PT", // Portugal
    "ES", // Espanha
    "FR", // França
  ],

  // Range de partida
  dateFrom: "01/06/2026",
  dateTo: "30/06/2026",

  // Duração da viagem
  nightsMin: 5,
  nightsMax: 10,

  // Filtros
  maxStopovers: 1,
  adults: 1,
  currency: "BRL",

  // Alertas
  priceThreshold: 3000, // Alertar se < R$ 3.000

  // Resultados
  limit: 20,
  sortBy: "price",
};
```

---

## Comparação: Antes vs Depois

### Antes (Amadeus)

- 90 requisições (2 origens × 9 destinos × 5 datas)
- ~45 segundos de execução
- Dados fictícios
- Datas fixas

### Depois (Kiwi)

- **4-8 requisições** (por origem × região)
- ~5 segundos de execução
- **Dados reais**
- **Datas flexíveis**
- Duração flexível
- Link direto para compra

---

## Credenciais Necessárias

```env
# .env

# Kiwi Tequila (substituir Amadeus)
KIWI_API_KEY=sua_api_key_aqui

# Notificações (escolher um)
TELEGRAM_BOT_TOKEN=seu_token
TELEGRAM_CHAT_ID=seu_chat_id

# Ou CallMeBot
CALLMEBOT_PHONE=5511999999999
CALLMEBOT_API_KEY=sua_api_key

# Trigger.dev
TRIGGER_SECRET_KEY=tr_dev_xxx
```

---

## Próximos Passos

1. **Você**: Criar conta em https://tequila.kiwi.com/
2. **Você**: Obter API Key e compartilhar
3. **Claude**: Implementar `src/services/kiwi.ts`
4. **Claude**: Atualizar monitor e configurações
5. **Testar**: Rodar busca com dados reais
6. **Configurar**: Notificações via Telegram
