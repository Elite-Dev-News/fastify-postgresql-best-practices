import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { Type } from 'typebox'
import * as store from '../db/books.ts'
import {
  Book, BookPage, ErrorBody, IdParams, NewBook, PageQuery
} from './schemas.ts'

const notFound = {
  statusCode: 404, error: 'Not Found', message: 'Book not found'
} as const

export const books: FastifyPluginAsyncTypebox = async (app) => {
  app.get('/books', {
    schema: { querystring: PageQuery, response: { 200: BookPage } }
  }, async (req) => {
    const { after = 0, limit } = req.query
    const rows = await store.listBooks(app.db, after, limit + 1)
    const items = rows.slice(0, limit)
    const last = items.at(-1)
    const next = rows.length > limit && last ? last.id : null
    return { items, next }
  })

  app.get('/books/:id', {
    schema: {
      params: IdParams,
      response: { 200: Book, 404: ErrorBody }
    }
  }, async (req, reply) => {
    const book = await store.getBook(app.db, req.params.id)
    return book ?? reply.code(404).send(notFound)
  })

  app.post('/books', {
    schema: { body: NewBook, response: { 201: Book } }
  }, async (req, reply) => {
    const book = await store.createBook(app.db, req.body)
    return reply.code(201).send(book)
  })

  app.delete('/books/:id', {
    schema: {
      params: IdParams,
      response: { 204: Type.Null(), 404: ErrorBody }
    }
  }, async (req, reply) => {
    const deleted = await store.deleteBook(app.db, req.params.id)
    if (!deleted) return reply.code(404).send(notFound)
    return reply.code(204).send(null)
  })

  app.delete('/authors/:id', {
    schema: {
      params: IdParams,
      response: { 204: Type.Null(), 404: ErrorBody }
    }
  }, async (req, reply) => {
    const deleted = await store.deleteAuthor(app.db, req.params.id)
    if (!deleted) {
      return reply.code(404).send({ ...notFound, message: 'Author not found' })
    }
    return reply.code(204).send(null)
  })
}
