# Portfolio — ISBA2438 Assignment 3

A personal portfolio built with Next.js (App Router, TypeScript, CSS modules).
It includes the static portfolio pages, a blog with admin CRUD, a Learning
Resource Library whose resources and per-browser "My Learning List" are
persisted in PostgreSQL through Prisma, and contact forms backed by a JSON
file on the server.

## Quick start with Docker (fresh checkout)

```bash
# 1. Create your .env (database credentials and local DATABASE_URL)
cp .env.example .env

# 2. Build and start both containers (PostgreSQL + the Next.js app)
docker compose up -d --build

# 3. Wait for the app to be ready (its first start applies the
#    migrations), then load the sample data inside the app container
docker compose exec app npx prisma db seed
```

Then open **http://127.0.0.1:3000** (the library is at `/resources`).

What you get:

- `db` — PostgreSQL 17, port bound to `127.0.0.1:5433`, data in the named
  volume `pgdata` (survives `docker compose down`).
- `app` — the Next.js app on `http://127.0.0.1:3000`. On start it applies
  migrations with `prisma migrate deploy`, then runs `next start`.

Stop with `docker compose down` (keeps the database volume) or
`docker compose down -v` (deletes it).

Sample env values (from `.env.example`):

```
DATABASE_URL="postgresql://portfolio:portfolio@localhost:5433/portfolio?schema=public"
POSTGRES_USER="portfolio"
POSTGRES_PASSWORD="portfolio"
POSTGRES_DB="portfolio"
```

The app container gets its own `DATABASE_URL` (host `db` instead of
`localhost`) from `docker-compose.yml`.

## Local development (app on your machine, database in Docker)

Use the same `.env` as above; the `db` container alone provides PostgreSQL:

```bash
npm install
npx prisma generate
docker compose up -d db    # PostgreSQL on 127.0.0.1:5433
npx prisma migrate dev     # apply migrations (or: npx prisma migrate deploy)
npx prisma db seed         # sample categories, resources, saved items
npm run dev                # development server on http://localhost:3000
```

For a production-style run:

```bash
npm run build
npm start                  # http://localhost:3000
```

## Using the library on /resources

1. Open `http://127.0.0.1:3000/resources`.
2. Find a resource card and click **Save to My Learning List**. The button
   changes to **Saved to My Learning List** and disables — each browser can
   save a resource only once. (Your browser receives a `learning-list-id`
   cookie; that identifies your list on the server.)
3. Scroll to **My Learning List** below the cards. Your item shows its
   title and category with **No note yet.** — click **Add note**, type in
   the textarea, then click **Save note**.
4. Use **Edit note** to change the text and **Remove** to take the item off
   your list. Refresh the page — the title, category, and note are still
   there, stored in PostgreSQL for your browser's cookie.

Admins manage the library itself (add/edit/delete resources) at
`http://127.0.0.1:3000/admin/resources`.

## Data model in plain English

Two one-to-many relationships connect the three tables:

- **One category has many resources.** A category such as "Databases" or
  "Cloud & DevOps" is just a label, and any number of resources can carry
  that label. Each individual resource, however, belongs to exactly one
  category — that is why `Resource` stores a `categoryId`.
- **One resource can be saved by many browsers.** The library resource
  "Prisma ORM Documentation" exists once, but every visitor who clicks Save
  gets their own `SavedResource` entry pointing at it — with their own note
  and save date. Each `SavedResource` row references exactly one resource
  (`resourceId`), and the `listId` (the browser's cookie value) keeps each
  person's list separate. The database refuses the same
  list+resource pair twice, which is how duplicate saves are blocked.

## Database (Prisma + PostgreSQL)

- Schema: `prisma/schema.prisma` — `Category` (many) → `Resource` (many
  saved-by) → `SavedResource` (optional note, unique per list+resource).
- Migrations: `prisma/migrations/` (init migration created the three tables).
- Seed: `prisma/seed.ts` — `npx prisma db seed` locally or
  `docker compose exec app npx prisma db seed` in Docker (idempotent
  upserts).

## Features and where to find them

| Feature | Public page | Admin page | API |
| --- | --- | --- | --- |
| Portfolio | `/`, `/about-me` | — | — |
| Projects | `/projects`, `/projects/[slug]` | `/admin/projects` | `/api/projects` |
| Blog | `/blogs`, `/blogs/[slug]` | `/admin/blogs` | `/api/blogs` |
| Resources (PostgreSQL) | `/resources` | `/admin/resources` | `/api/resources` |
| My Learning List (PostgreSQL) | `/resources` | — | `/api/my-learning` |
| Contact | `/contact-me-server-form` (Server Action), `/contact-me` (JSON/fetch) | `/admin/contacts` (opt-in, see below) | `POST /api/contacts`, `POST /api/contact` |

## Learning Resource Library (PostgreSQL)

- Resources are stored in PostgreSQL via Prisma; the admin CRUD reuses the
  same `/api/resources` routes as before (title, link, category). Creating a
  resource with a new category saves the category and resource in one
  transaction.
- On `/resources`, visitors save a resource to their personal "My Learning
  List" via `/api/my-learning`. Each browser gets an httpOnly
  `learning-list-id` cookie; the list is stored server-side keyed by that
  cookie, so title, category, and note survive a refresh. Duplicate saves are
  rejected by the database's unique rule (`409`, no server error). Notes can
  be edited (`PATCH`) and items removed (`DELETE`). Invalid requests are
  rejected with `400` and nothing is saved.

## Backend JSON storage (non-database features)

All server-side data that is not in PostgreSQL lives in `data/`:

- `projects.json`, `blogs.json` — content edited through the
  admin pages.
- `submissions.json` — contact form submissions. **This file is gitignored**
  (see `.gitignore`) so real submissions never enter version control. Server
  logs record only method, route, and status (`[api] POST /api/resources -> 201`)
  — never form contents.

## Enabling contact management (local demo only, off by default)

Contact submission management is disabled by default. To enable it for a
local demo:

1. Create a `.env.local` file with:
   ```
   CONTACT_ADMIN_ENABLED=true
   ```
   (or prefix the start command: `CONTACT_ADMIN_ENABLED=true npm start`)
2. Restart the server.
3. Open `http://localhost:3000/admin/contacts`.

When enabled, viewing, editing, and deleting submissions is still limited to
requests from your own machine (localhost) — remote requests get `403`. The
public contact forms work regardless of this setting. With the setting off,
the admin page explains that management is unavailable and the admin API
returns `403`.

## Project structure

```
app/            pages, admin pages, API routes, shared components
lib/            validation, JSON stores, request handlers, access rules
data/           JSON files the server reads and writes
```

Each content feature follows the same split: a pure validation module
(`lib/<feature>-validation.ts`), a store owning its JSON file
(`lib/<feature>-store.ts`), and request handlers
(`lib/<feature>-request.ts`).
