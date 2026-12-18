import { buildApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'
import { withTransaction } from '../src/db/tx.ts'

const app = buildApp({ config: loadConfig() })
const mode = process.argv[2] ?? 'pool'
const serial = process.argv[3] === 'one-at-a-time'

const AUTHOR = `INSERT INTO authors (name) VALUES ($1)
  ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`
const BOOK = `INSERT INTO books (isbn, title, author_id, price_cents)
  VALUES ($1, 'Ghost Book', $2, 999)`

async function onPool(author: string, isbn: string): Promise<void> {
  try {
    await app.db.query('BEGIN')
    const a = await app.db.query(AUTHOR, [author])
    await app.db.query(BOOK, [isbn, a.rows[0]?.id])
    await app.db.query('COMMIT')
  } catch (err) {
    await app.db.query('ROLLBACK')
    throw err
  }
}

async function onOneClient(author: string, isbn: string): Promise<void> {
  await withTransaction(app.db, async (client) => {
    const a = await client.query(AUTHOR, [author])
    await client.query(BOOK, [isbn, a.rows[0]?.id])
  })
}

await app.ready()
await app.db.query(`DELETE FROM books WHERE title = 'Ghost Book'`)
await app.db.query(`DELETE FROM authors WHERE name LIKE 'Ghost Writer%'`)

const create = mode === 'fixed' ? onOneClient : onPool
const DUPLICATE = '9780451524935'
const jobs = Array.from({ length: 20 }, (_, i) => ({
  author: `Ghost Writer ${i}`,
  isbn: i % 2 === 0 ? `97900000000${String(i).padStart(2, '0')}` : DUPLICATE
}))
const results: PromiseSettledResult<void>[] = []
if (serial) {
  for (const job of jobs) {
    results.push(...await Promise.allSettled([create(job.author, job.isbn)]))
  }
} else {
  results.push(...await Promise.allSettled(
    jobs.map((job) => create(job.author, job.isbn))
  ))
}
const ok = results.filter((r) => r.status === 'fulfilled').length
const how = serial ? 'one at a time' : 'all at once'
console.log(`mode=${mode}, ${how}: ${ok} succeeded, ${20 - ok} failed`)
const reasons = new Map<string, number>()
for (const r of results) {
  if (r.status === 'fulfilled') continue
  const msg = r.reason instanceof Error ? r.reason.message : String(r.reason)
  reasons.set(msg, (reasons.get(msg) ?? 0) + 1)
}
for (const [msg, n] of reasons) console.log(`  ${n} x ${msg}`)

const { rows } = await app.db.query(
  `SELECT count(*)::int AS orphans FROM authors a
   WHERE a.name LIKE 'Ghost Writer%'
     AND NOT EXISTS (SELECT 1 FROM books b WHERE b.author_id = a.id)`
)
const books = await app.db.query(
  `SELECT count(*)::int AS n FROM books WHERE title = 'Ghost Book'`
)
console.log(`ghost books saved: ${books.rows[0]?.n}`)
console.log(`authors with no book (should be 0): ${rows[0]?.orphans}`)
await app.db.query(`DELETE FROM books WHERE title = 'Ghost Book'`)
await app.db.query(`DELETE FROM authors WHERE name LIKE 'Ghost Writer%'`)
await app.close()
