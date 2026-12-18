import fp from 'fastify-plugin'
import pg from 'pg'

interface Mapped {
  readonly statusCode: number
  readonly error: string
  readonly message: string
}

const PG_ERRORS: Readonly<Record<string, Mapped>> = {
  '23505': conflict('That value already exists'),
  '23503': conflict('A linked row is missing or still in use'),
  '22P02': {
    statusCode: 400, error: 'Bad Request', message: 'Invalid input value'
  },
  '57014': {
    statusCode: 503,
    error: 'Service Unavailable',
    message: 'The database took too long'
  }
}

const UNKNOWN: Mapped = {
  statusCode: 500,
  error: 'Internal Server Error',
  message: 'Something went wrong'
}

function conflict(message: string): Mapped {
  return { statusCode: 409, error: 'Conflict', message }
}

function isClientError(err: unknown): boolean {
  if (!(err instanceof Error) || !('statusCode' in err)) return false
  return typeof err.statusCode === 'number' && err.statusCode < 500
}

export const errors = fp(async (app) => {
  app.setErrorHandler((err, req, reply) => {
    if (isClientError(err)) return reply.send(err)

    const pgCode = err instanceof pg.DatabaseError ? err.code : undefined
    const mapped = pgCode === undefined ? undefined : PG_ERRORS[pgCode]
    if (mapped === undefined) {
      req.log.error({ err }, 'request failed')
      return reply.code(UNKNOWN.statusCode).send(UNKNOWN)
    }

    req.log.warn({ pgCode }, mapped.message)
    return reply.code(mapped.statusCode).send(mapped)
  })
}, { name: 'errors' })
