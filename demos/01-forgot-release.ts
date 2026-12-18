import { buildApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'
import { withTransaction } from '../src/db/tx.ts'
import { listenWithGrace } from '../src/lifecycle.ts'

const config = loadConfig()
const app = buildApp({ config, logger: { level: 'warn' } })

const BUMP = 'UPDATE books SET price_cents = price_cents + 1 WHERE id = 1'

app.post('/demo/leaky-bump', async () => {
  const client = await app.db.connect()
  await client.query('BEGIN')
  await client.query(BUMP)
  await client.query('COMMIT')
  return { ok: true }
})

app.post('/demo/fixed-bump', async () => {
  await withTransaction(app.db, (client) => client.query(BUMP))
  return { ok: true }
})

app.get('/demo/pool', async () => ({
  total: app.db.totalCount,
  idle: app.db.idleCount,
  waiting: app.db.waitingCount
}))

await listenWithGrace(app, config)
