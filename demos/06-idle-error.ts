import pg from 'pg'
import { loadConfig } from '../src/config.ts'

const pool = new pg.Pool({
  connectionString: loadConfig().DATABASE_URL,
  idleTimeoutMillis: 60_000
})
if (process.argv[2] === 'handled') {
  pool.on('error', (err) => {
    console.log(`pool error handled: ${err.message}`)
  })
}

const first = await pool.query('SELECT pg_backend_pid() AS pid')
console.log(`connected, backend pid ${first.rows[0]?.pid}; client now idle`)

const deadline = Date.now() + 30_000
for (;;) {
  await new Promise((resolve) => setTimeout(resolve, 1000))
  try {
    const next = await pool.query('SELECT pg_backend_pid() AS pid')
    if (next.rows[0]?.pid !== first.rows[0]?.pid) {
      console.log(`still running, new backend pid ${next.rows[0]?.pid}`)
      break
    }
  } catch (err) {
    if (Date.now() > deadline) throw err
  }
}
await pool.end()
