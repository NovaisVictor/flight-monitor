import { z } from 'zod'

export const monitorConfigSchema = z.object({
  origins: z.array(z.string().length(3)),
  destinations: z.array(z.string().length(3)),
  dateRange: z.object({
    start: z.string(),
    end: z.string()
  }),
  priceThreshold: z.number().optional(),
  enabled: z.boolean().default(true)
})

export const updateConfigSchema = monitorConfigSchema.partial()

export type MonitorConfig = z.infer<typeof monitorConfigSchema>
