# HMS API

Express 5 + Prisma 6 + MySQL 8 REST API for the front-office modules.

## Setup

1. `cp .env.example .env` and set `DATABASE_URL=mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE_NAME`.
   The database name is taken only from this URL; change it here to use a different database.
   The MySQL user needs permission to create that database (or create it yourself first).
2. `pnpm install`
3. `pnpm db:setup` — creates the database named in `DATABASE_URL` if needed, applies `prisma/migrations`
   and loads the demo data (`prisma/seed.ts`).
5. `pnpm dev` — starts on http://127.0.0.1:4000/api with reload on save.

| Script | Purpose |
|---|---|
| `pnpm dev` / `pnpm start` | run with reload / run the built output (`pnpm build` first) |
| `pnpm db:setup` | create the database from `DATABASE_URL`, migrate and seed |
| `pnpm db:create` | only create the database named in `DATABASE_URL` |
| `pnpm db:deploy` | apply pending migrations |
| `pnpm db:migration` | create a new migration after editing `schema.prisma` |
| `pnpm db:reset` | drop everything, re-migrate and re-seed (development only) |
| `pnpm typecheck` | TypeScript check |

## Request flow

`Routes` → `Controllers` (validate with `Validators`) → `BusinessServices` (rules, numbering,
transactions) → `Repositories` (Prisma) → MySQL. Responses use the shapes in `Models`, which match
the frontend's `web/src/features/*/types.ts`. Errors return `{message, details?}` with 400 / 404 / 409 / 503.

`GET /api/health` returns 200 only when the database answers; the frontend falls back to local
demo data otherwise.

## Endpoints

| Method | Path | |
|---|---|---|
| GET | `/health` | API + database status |
| GET | `/reference/doctors`, `/reference/departments` | select options |
| GET / POST | `/patients` | list (search, from, to) / register |
| GET / PUT | `/patients/:patientNo` | profile / edit |
| GET | `/patients/:patientNo/visits` | visit history |
| GET / POST | `/op-visits` | list with stats / new OP registration |
| PATCH | `/op-visits/:visitNo/status` | queue moves, cancel |
| GET / POST | `/ip-admissions` | list with stats / admit |
| POST | `/ip-admissions/:no/transfer` · `/discharge` · `/cancel` · `/intimation` | bed actions |
| GET | `/beds`, `/beds/vacant` | ward overview / vacant beds |
| GET / POST | `/appointments` | list with stats / book |
| GET | `/appointments/:no` | one appointment |
| PUT | `/appointments/:no/reschedule` | new doctor / slot |
| PATCH | `/appointments/:no/status` | check-in, cancel |
| GET / POST | `/counselling-sessions` | records / add session |
| GET | `/follow-ups` | follow-up due list |

## Database

See `database/schema-diagram.md` for the ER diagram and data flow, and `database/schema.sql`
for the plain MySQL DDL. Settings defaults live in `src/AppSettings/appsettings.json`; `.env` overrides them.
