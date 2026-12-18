import { buildApp } from './app.ts'
import { loadConfig } from './config.ts'
import { listenWithGrace } from './lifecycle.ts'

const config = loadConfig()
const app = buildApp({ config, logger: { level: config.LOG_LEVEL } })
await listenWithGrace(app, config)
