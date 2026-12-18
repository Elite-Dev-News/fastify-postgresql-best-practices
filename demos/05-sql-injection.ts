import { Type } from 'typebox'
import { buildApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'

const app = buildApp({ config: loadConfig() })
const Search = Type.Object({ title: Type.String() })

app.get('/search-unsafe', {
  schema: { querystring: Search }
}, async (req) => {
  const sql = `SELECT id, title FROM books WHERE title = '${req.query.title}'`
  const { rows } = await app.db.query(sql)
  return rows
})

app.get('/search', {
  schema: { querystring: Search }
}, async (req) => {
  const { rows } = await app.db.query(
    'SELECT id, title FROM books WHERE title = $1', [req.query.title]
  )
  return rows
})

await app.ready()
for (const [path, title] of [
  ['/search-unsafe', 'Emma'],
  ['/search-unsafe', `x' OR '1'='1`],
  ['/search-unsafe', `x' UNION SELECT 0, current_user || ' ' || version() --`],
  ['/search', `x' OR '1'='1`]
] as const) {
  const url = `${path}?title=${encodeURIComponent(title)}`
  const res = await app.inject({ url })
  console.log(`${path} title=${title}\n  -> ${res.statusCode} ${res.body}`)
}
await app.close()
