import type { Pool } from 'pg'
import { Compile } from 'typebox/compile'
import { Type, type Static } from 'typebox'
import { Book, type NewBook } from '../routes/schemas.ts'
import { withTransaction } from './tx.ts'

const bookRow = Compile(Book)
const idRow = Compile(Type.Object({ id: Type.Integer() }))

const SELECT_BOOKS = `
  SELECT b.id, b.isbn, b.title, a.name AS author,
         b.year, b.price_cents AS "priceCents"
  FROM books b
  JOIN authors a ON a.id = b.author_id`

export async function listBooks(
  pool: Pool, after: number, limit: number
): Promise<Book[]> {
  const { rows } = await pool.query(
    `${SELECT_BOOKS} WHERE b.id > $1 ORDER BY b.id LIMIT $2`,
    [after, limit]
  )
  return rows.map((row) => bookRow.Parse(row))
}

export async function getBook(
  pool: Pool, id: number
): Promise<Book | undefined> {
  const { rows } = await pool.query(`${SELECT_BOOKS} WHERE b.id = $1`, [id])
  return rows.length === 0 ? undefined : bookRow.Parse(rows[0])
}

export async function createBook(
  pool: Pool, input: Static<typeof NewBook>
): Promise<Book> {
  return withTransaction(pool, async (client) => {
    const author = await client.query(
      `INSERT INTO authors (name) VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [input.author]
    )
    const book = await client.query(
      `INSERT INTO books (isbn, title, author_id, year, price_cents)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [input.isbn, input.title, idRow.Parse(author.rows[0]).id,
        input.year ?? null, input.priceCents]
    )
    const { id } = idRow.Parse(book.rows[0])
    return { ...input, id, year: input.year ?? null }
  })
}

export async function deleteBook(pool: Pool, id: number): Promise<boolean> {
  const { rowCount } = await pool.query(
    'DELETE FROM books WHERE id = $1', [id]
  )
  return rowCount === 1
}

export async function deleteAuthor(
  pool: Pool, id: number
): Promise<boolean> {
  const { rowCount } = await pool.query(
    'DELETE FROM authors WHERE id = $1', [id]
  )
  return rowCount === 1
}
