import pg from 'pg'
import { Type } from 'typebox'
import { buildApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'

const app = buildApp({ config: loadConfig() })
const COUNT = 'SELECT count(*) AS total FROM books'
const Total = Type.Object({ total: Type.Integer() })

app.get('/no-schema', async () => {
  const { rows } = await app.db.query(COUNT)
  return rows[0]
})

app.get('/with-schema', {
  schema: { response: { 200: Total } }
}, async () => {
  const { rows } = await app.db.query(COUNT)
  return rows[0]
})

app.get('/with-schema-bad', {
  schema: { response: { 200: Total } }
  // @ts-expect-error deliberately wrong type to show the runtime check
}, async () => ({ total: 'lots' }))

app.get('/cast-int', async () => {
  const { rows } = await app.db.query(
    'SELECT count(*)::int AS total FROM books'
  )
  return rows[0]
})

app.get('/type-parser', async () => {
  pg.types.setTypeParser(pg.types.builtins.INT8, (v) => Number(v))
  const { rows } = await app.db.query(COUNT)
  return rows[0]
})

app.get('/type-parser-big', async () => {
  const { rows } = await app.db.query(
    'SELECT 9007199254740993::bigint AS big'
  )
  return rows[0]
})

app.addHook('onError', async (_req, _reply, err) => {
  console.log(`  server-side error: ${err.message}`)
})

await app.ready()
for (const url of process.argv.slice(2)) {
  const res = await app.inject({ url })
  console.log(`GET ${url} -> ${res.statusCode} ${res.body}`)
}
await app.close()
