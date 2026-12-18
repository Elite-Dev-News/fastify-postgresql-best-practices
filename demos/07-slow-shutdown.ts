import { buildApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'
import { listenWithGrace } from '../src/lifecycle.ts'

const config = loadConfig()
const app = buildApp({ config, logger: { level: config.LOG_LEVEL } })

app.get('/demo/report', async () => {
  await app.db.query('SELECT pg_sleep(3)')
  return { report: 'done' }
})

await listenWithGrace(app, config)
