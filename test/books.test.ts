import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import {
  PostgreSqlContainer, type StartedPostgreSqlContainer
} from '@testcontainers/postgresql'
import { runner } from 'node-pg-migrate'
import { buildApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'

const dune = {
  isbn: '9780441172719',
  title: 'Dune',
  author: 'Frank Herbert',
  year: 1965,
  priceCents: 1599
}

describe('books API on real Postgres', () => {
  let pg: StartedPostgreSqlContainer
  let app: ReturnType<typeof buildApp>

  before(async () => {
    pg = await new PostgreSqlContainer('postgres:18-alpine').start()
    const url = pg.getConnectionUri()
    await runner({
      databaseUrl: url,
      dir: 'migrations',
      direction: 'up',
      migrationsTable: 'pgmigrations',
      log: () => {}
    })
    const config = loadConfig({
      DATABASE_URL: url,
      PG_STATEMENT_TIMEOUT_MS: '200'
    })
    app = buildApp({ config })
    app.get('/test/slow', async () => {
      await app.db.query('SELECT pg_sleep(1)')
      return { done: true }
    })
    await app.ready()
  })

  after(async () => {
    await app?.close()
    await pg?.stop()
  })

  it('creates a book and reads it back', async () => {
    const created = await app.inject({
      method: 'POST', url: '/books', payload: dune
    })
    assert.equal(created.statusCode, 201)
    const { id } = created.json()

    const read = await app.inject({ url: `/books/${id}` })
    assert.equal(read.statusCode, 200)
    assert.deepEqual(read.json(), { ...dune, id })
  })

  it('answers a duplicate ISBN with 409 and no SQL detail', async () => {
    const res = await app.inject({
      method: 'POST', url: '/books', payload: dune
    })
    assert.equal(res.statusCode, 409)
    assert.deepEqual(res.json(), {
      statusCode: 409,
      error: 'Conflict',
      message: 'That value already exists'
    })
  })

  it('rolls back the new author when the book insert fails', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/books',
      payload: { ...dune, author: 'Nobody Real' }
    })
    assert.equal(res.statusCode, 409)
    const { rows } = await app.db.query(
      'SELECT count(*)::int AS n FROM authors WHERE name = $1',
      ['Nobody Real']
    )
    assert.deepEqual(rows, [{ n: 0 }])
  })

  it('pages through books with a keyset cursor', async () => {
    for (const n of [1, 2]) {
      await app.inject({
        method: 'POST',
        url: '/books',
        payload: { ...dune, isbn: `978000000000${n}`, title: `Vol ${n}` }
      })
    }
    const first = (await app.inject({ url: '/books?limit=2' })).json()
    assert.equal(first.items.length, 2)
    assert.equal(typeof first.next, 'number')

    const rest = await app.inject({ url: `/books?limit=2&after=${first.next}` })
    assert.equal(rest.json().items.length, 1)
    assert.equal(rest.json().next, null)
  })

  it('rejects a bad limit with 400 before touching the db', async () => {
    const res = await app.inject({ url: '/books?limit=0' })
    assert.equal(res.statusCode, 400)
    assert.equal(res.json().message, 'querystring/limit must be >= 1')
  })

  it('refuses to delete an author who still has books', async () => {
    const res = await app.inject({ method: 'DELETE', url: '/authors/1' })
    assert.equal(res.statusCode, 409)
  })

  it('maps a statement timeout to 503', async () => {
    const res = await app.inject({ url: '/test/slow' })
    assert.equal(res.statusCode, 503)
    assert.equal(res.json().message, 'The database took too long')
  })
})
