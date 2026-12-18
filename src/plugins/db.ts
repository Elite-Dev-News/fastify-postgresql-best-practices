import fp from 'fastify-plugin'
import pg from 'pg'

declare module 'fastify' {
  interface FastifyInstance {
    db: pg.Pool
  }
}

export interface DbOptions {
  connectionString: string
  max: number
  connectTimeoutMs: number
  statementTimeoutMs: number
}

export const db = fp<DbOptions>(async (app, opts) => {
  const pool = new pg.Pool({
    connectionString: opts.connectionString,
    max: opts.max,
    connectionTimeoutMillis: opts.connectTimeoutMs,
    idleTimeoutMillis: 30_000,
    statement_timeout: opts.statementTimeoutMs,
    application_name: 'bookstore-api'
  })

  pool.on('error', (err) => {
    app.log.error({ err }, 'idle postgres client error')
  })

  try {
    await pool.query('SELECT 1')
  } catch (err) {
    await pool.end()
    throw new Error('cannot reach postgres at startup', { cause: err })
  }

  app.decorate('db', pool)
  app.addHook('onClose', async () => {
    await pool.end()
  })
}, { name: 'db' })
