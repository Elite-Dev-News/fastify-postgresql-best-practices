# Fastify PostgreSQL Best Practices: pool, transactions, migrations, tests

The full code from the Elite Dev News video **Fastify PostgreSQL Best Practices**.

Video: https://youtu.be/XgqQ0ekisp8

Part 7 of the **Best Practices & Integrations** series. It continues the bookstore API from the beginner
Fastify 5 tutorial (https://youtu.be/ZPex3Hixyk4) and moves it from SQLite to PostgreSQL the way a senior
developer would wire it: a tuned [node-postgres](https://node-postgres.com/) pool that fails fast, a
transaction helper that always releases its client, errors mapped to clean HTTP replies (409, 400, 503)
without leaking SQL details, [node-pg-migrate](https://github.com/salsita/node-pg-migrate) migrations that
are safe to run from two replicas at once, keyset pagination, graceful shutdown with
[close-with-grace](https://github.com/mcollina/close-with-grace), and tests against a real Postgres with
[Testcontainers](https://node.testcontainers.org/).

TypeScript runs directly on **Node 24** (built-in type stripping, no build step); `tsc --noEmit` only type-checks.

Tested with **Node 24.22.3**, **PostgreSQL 18.7**, fastify 5.12.10, pg 8.23.1, @fastify/type-provider-typebox 6.3.1,
typebox 1.4.10, env-schema 8.0.2, close-with-grace 2.5.0, node-pg-migrate 9.0.1, @testcontainers/postgresql 12.2.3,
TypeScript 7.1.2.

## Run it

```bash
git clone https://github.com/Elite-Dev-News/fastify-postgresql-best-practices
cd fastify-postgresql-best-practices
docker compose up -d --wait        # Postgres on 127.0.0.1:5437 (set PG_PORT to change it)
cp .env.example .env && set -a && . ./.env && set +a
npm ci
npm run migrate                     # never at app boot; waits if another replica is migrating
npm run seed
npm start                           # http://127.0.0.1:3000/books
```

```bash
npm test             # starts its own Postgres container, so Docker must be running
npm run typecheck
```

## What each part shows

| Part | Code | Run |
| --- | --- | --- |
| Config that fails fast | [src/config.ts](src/config.ts) | `npm start` without `DATABASE_URL` |
| A tuned pool | [src/plugins/db.ts](src/plugins/db.ts) | |
| Errors mapped to HTTP | [src/plugins/errors.ts](src/plugins/errors.ts) | |
| Transactions that always release | [src/db/tx.ts](src/db/tx.ts), [src/db/books.ts](src/db/books.ts) | |
| Routes, schemas, keyset pagination | [src/routes/](src/routes/) | |
| Graceful shutdown | [src/lifecycle.ts](src/lifecycle.ts) | |
| Migrations | [migrations/](migrations/) | `npm run migrate` |
| Tests | [test/](test/) | `npm test` |
| Bug: forgot `release()` | [demos/01-forgot-release.ts](demos/01-forgot-release.ts) | `PG_POOL_MAX=2 PG_CONNECT_TIMEOUT_MS=0 node demos/01-forgot-release.ts`, then POST `/demo/leaky-bump` 3 times |
| Bug: count comes back as a string | [demos/02-count-string.ts](demos/02-count-string.ts) | `node demos/02-count-string.ts` |
| Bug: duplicate ISBN as a 500 | [demos/03-duplicate-isbn.ts](demos/03-duplicate-isbn.ts) | `node demos/03-duplicate-isbn.ts [mapped]` |
| Bug: BEGIN on the pool | [demos/04-begin-on-pool.ts](demos/04-begin-on-pool.ts) | `node demos/04-begin-on-pool.ts pool` or `fixed` |
| Bug: SQL injection | [demos/05-sql-injection.ts](demos/05-sql-injection.ts) | `node demos/05-sql-injection.ts` |
| Bug: idle client error crash | [demos/06-idle-error.ts](demos/06-idle-error.ts) | `node demos/06-idle-error.ts [handled]` while running `docker compose restart db` |
| Slow request during shutdown | [demos/07-slow-shutdown.ts](demos/07-slow-shutdown.ts) | |
| Two migrations at once | [demos/slow-migration/](demos/slow-migration/) | |

The demos are deliberately wrong code that shows a bug; `src/` is the fixed version.

## Notes

- Fastify 5 ignores incoming request-id headers by default (`requestIdHeader: false`); Fastify 4 used `request-id`.
- Listen on an IP (`127.0.0.1`, or `0.0.0.0` in a container), not `localhost`.
- `setTypeParser(INT8, Number)` loses precision above 2^53; this app casts `count(*)::int` instead.

Not affiliated with the Fastify project or the PostgreSQL Global Development Group.

## License

MIT
