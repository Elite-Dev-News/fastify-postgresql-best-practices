import { Type, type Static } from 'typebox'

export const Book = Type.Object({
  id: Type.Integer(),
  isbn: Type.String(),
  title: Type.String(),
  author: Type.String(),
  year: Type.Union([Type.Integer(), Type.Null()]),
  priceCents: Type.Integer()
})
export type Book = Static<typeof Book>

export const NewBook = Type.Object({
  isbn: Type.String({ pattern: '^[0-9]{13}$' }),
  title: Type.String({ minLength: 1, maxLength: 200 }),
  author: Type.String({ minLength: 1, maxLength: 100 }),
  year: Type.Optional(Type.Integer({ minimum: 0, maximum: 2100 })),
  priceCents: Type.Integer({ minimum: 0 })
}, { additionalProperties: false })

export const IdParams = Type.Object({
  id: Type.Integer({ minimum: 1 })
})

export const PageQuery = Type.Object({
  after: Type.Optional(Type.Integer({ minimum: 0 })),
  limit: Type.Integer({ minimum: 1, maximum: 100, default: 20 })
})

export const BookPage = Type.Object({
  items: Type.Array(Book),
  next: Type.Union([Type.Integer(), Type.Null()])
})

export const ErrorBody = Type.Object({
  statusCode: Type.Integer(),
  error: Type.String(),
  message: Type.String()
})
