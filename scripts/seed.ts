import pg from 'pg'
import { loadConfig } from '../src/config.ts'

const BOOKS = [
  ['9780451524935', 'Nineteen Eighty-Four', 'George Orwell', 1949, 1299],
  ['9780451526342', 'Animal Farm', 'George Orwell', 1945, 899],
  ['9780141439518', 'Pride and Prejudice', 'Jane Austen', 1813, 999],
  ['9780141439587', 'Emma', 'Jane Austen', 1815, 950],
  ['9780486282114', 'Frankenstein', 'Mary Shelley', 1818, 1099],
  ['9780547928227', 'The Hobbit', 'J.R.R. Tolkien', 1937, 1499]
] as const

const pool = new pg.Pool({ connectionString: loadConfig().DATABASE_URL })
try {
  for (const [isbn, title, author, year, price] of BOOKS) {
    await pool.query(
      `WITH a AS (
         INSERT INTO authors (name) VALUES ($3)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id)
       INSERT INTO books (isbn, title, author_id, year, price_cents)
       SELECT $1, $2, a.id, $4, $5 FROM a
       ON CONFLICT (isbn) DO NOTHING`,
      [isbn, title, author, year, price]
    )
  }
  console.log(`seeded ${BOOKS.length} books`)
} finally {
  await pool.end()
}
