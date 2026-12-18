-- Up Migration
CREATE TABLE authors (
  id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name    text NOT NULL UNIQUE,
  country text
);

CREATE TABLE books (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  isbn        text NOT NULL UNIQUE,
  title       text NOT NULL,
  author_id   integer NOT NULL REFERENCES authors (id),
  year        integer,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX books_author_id_idx ON books (author_id);

-- Down Migration
DROP TABLE books;
DROP TABLE authors;
