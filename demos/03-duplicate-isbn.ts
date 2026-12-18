import Fastify from 'fastify'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import { loadConfig } from '../src/config.ts'
import { db } from '../src/plugins/db.ts'
import { errors } from '../src/plugins/errors.ts'
import { books } from '../src/routes/books.ts'

const config = loadConfig()
const withMapping = process.argv[2] === 'mapped'

const app = Fastify().withTypeProvider<TypeBoxTypeProvider>()
if (withMapping) app.register(errors)
app.register(db, {
  connectionString: config.DATABASE_URL,
  max: 2,
  connectTimeoutMs: 2000,
  statementTimeoutMs: 2000
})
app.register(books)
await app.ready()

const res = await app.inject({
  method: 'POST',
  url: '/books',
  payload: {
    isbn: '9780451524935',
    title: 'Nineteen Eighty-Four',
    author: 'George Orwell',
    priceCents: 1299
  }
})
console.log(res.statusCode, res.body)
await app.close()
