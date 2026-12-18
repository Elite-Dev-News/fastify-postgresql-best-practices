import Fastify, { type FastifyServerOptions } from 'fastify'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import type { Config } from './config.ts'
import { db } from './plugins/db.ts'
import { errors } from './plugins/errors.ts'
import { books } from './routes/books.ts'

export interface AppOptions {
  config: Config
  logger?: FastifyServerOptions['logger']
}

export function buildApp({ config, logger = false }: AppOptions) {
  const app = Fastify({ logger }).withTypeProvider<TypeBoxTypeProvider>()

  app.register(errors)
  app.register(db, {
    connectionString: config.DATABASE_URL,
    max: config.PG_POOL_MAX,
    connectTimeoutMs: config.PG_CONNECT_TIMEOUT_MS,
    statementTimeoutMs: config.PG_STATEMENT_TIMEOUT_MS
  })
  app.register(books)

  app.get('/health', async () => ({ ok: true }))

  return app
}
