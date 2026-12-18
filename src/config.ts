import envSchema from 'env-schema'
import { Type, type Static } from 'typebox'

const ConfigSchema = Type.Object({
  DATABASE_URL: Type.String({ minLength: 1 }),
  HOST: Type.String({ default: '127.0.0.1' }),
  PORT: Type.Integer({ default: 3000 }),
  LOG_LEVEL: Type.String({ default: 'info' }),
  PG_POOL_MAX: Type.Integer({ minimum: 1, default: 10 }),
  PG_CONNECT_TIMEOUT_MS: Type.Integer({ minimum: 0, default: 5000 }),
  PG_STATEMENT_TIMEOUT_MS: Type.Integer({ minimum: 0, default: 5000 })
})

export type Config = Static<typeof ConfigSchema>

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return envSchema<Config>({ schema: ConfigSchema, data: env, env: false })
}
