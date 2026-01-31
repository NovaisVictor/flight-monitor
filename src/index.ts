import { Elysia } from 'elysia'
import { swagger } from '@elysiajs/swagger'
import { flightsRoutes } from './routes/flights'
import { healthRoutes } from './routes/health'

const app = new Elysia()
  .use(swagger({
    path: '/docs',
    documentation: {
      info: {
        title: 'Flight Monitor API',
        version: '1.0.0',
        description: 'API para monitoramento de preços de voos'
      },
      tags: [
        { name: 'Flights', description: 'Operações de voos' },
        { name: 'System', description: 'Operações do sistema' }
      ]
    }
  }))
  .use(healthRoutes)
  .use(flightsRoutes)
  .listen(process.env.PORT || 3000)

console.log(`🚀 Server running at http://localhost:${app.server?.port}`)
console.log(`📚 Docs available at http://localhost:${app.server?.port}/docs`)
