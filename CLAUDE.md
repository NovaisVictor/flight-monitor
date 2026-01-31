# Trigger.dev (v4)

**Background jobs para TypeScript. Usa `@trigger.dev/sdk`.**

## Task Básica

```ts
import { task } from "@trigger.dev/sdk";

export const myTask = task({
  id: "my-task",
  retry: { maxAttempts: 3 },
  run: async (payload: { data: string }) => {
    return { result: payload.data };
  },
});
```

## Scheduled Task (Cron)

```ts
import { schedules } from "@trigger.dev/sdk";

export const cronTask = schedules.task({
  id: "cron-task",
  cron: "0 */3 * * *", // A cada 3 horas
  run: async (payload) => {
    // payload.timestamp, payload.timezone, payload.lastTimestamp
    return { executed: true };
  },
});
```

## Triggering

```ts
// Trigger simples
const handle = await myTask.trigger({ data: "value" });

// Trigger e aguardar resultado
const result = await myTask.triggerAndWait({ data: "value" });
if (result.ok) {
  console.log(result.output);
}

// Batch (até 1.000 items)
const results = await myTask.batchTriggerAndWait([
  { payload: { data: "item1" } },
  { payload: { data: "item2" } },
]);
```

## Waits

```ts
import { wait } from "@trigger.dev/sdk";

await wait.for({ seconds: 30 });
await wait.for({ minutes: 5 });
await wait.until({ date: new Date("2024-12-25") });
```

## Configuração (trigger.config.ts)

```ts
import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  project: "<project-ref>",
  dirs: ["./src/trigger"],
  runtime: "node",
  retries: {
    enabledInDev: true,
    default: { maxAttempts: 3 },
  },
});
```

## CLI

```bash
npx trigger.dev@latest dev    # Desenvolvimento
npx trigger.dev@latest deploy # Deploy
```

## Regras

- **NUNCA** use `client.defineJob` (v2 deprecated)
- **NUNCA** use `Promise.all` com `triggerAndWait` ou `wait`
- Verifique `result.ok` antes de acessar `result.output`
- Waits > 5s são checkpointed (não consomem compute)
