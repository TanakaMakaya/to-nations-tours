# To Nations Tours

Website and content management system for [To Nations Tours](https://www.tonationstours.com), a travel company offering guided journeys across South Africa, Zimbabwe, Botswana, Eswatini and Lesotho.

Built with **Next.js 16**, **React 19**, **Tailwind CSS 4** and **Payload CMS 3**. The CMS runs inside the same Next.js app, so the website and the admin panel deploy together.

## What the client can edit

Everything is managed at **`/admin`**.

| Area | Type | What it controls |
| --- | --- | --- |
| Packages | Collection | Tour packages: itinerary, pricing, highlights, inclusions, FAQs, gallery |
| Destinations | Collection | Countries and regions, with images and descriptions |
| Activities | Collection | Experiences that packages can include |
| Journal | Collection | Travel Journal articles, with a rich text editor, images and tables |
| Media | Collection | Image library (stored in Vercel Blob) |
| Users | Collection | Admin and editor accounts |
| Home Page | Global | Hero, featured packages, "Why choose us" |
| About Page | Global | About page content |
| Site Settings | Global | Logo, favicon, contact details, social links, SEO defaults, footer |

Packages, Destinations, Activities and Journal articles have a **Draft / Published** status. Only published items appear on the public site.

### Live Preview

Open any Package, Destination, Journal article, or the Home / About / Site Settings pages in the admin and click **Live Preview**. The real website page loads beside the editor, with Mobile / Tablet / Desktop sizes. Save to see changes. Drafts are visible in the preview only, and only to signed-in editors.

## Tech stack

- Next.js (App Router) and TypeScript
- Payload CMS with the Postgres adapter (`@payloadcms/db-postgres`)
- Lexical rich text editor
- Vercel Blob for media storage (`@payloadcms/storage-vercel-blob`)
- Resend for booking enquiry emails
- Framer Motion and Lucide icons

## Getting started

### Prerequisites

- Node.js 20.9 or newer
- A PostgreSQL database (local, Neon, Vercel Postgres, etc.)
- A Vercel Blob read/write token for uploads

### Setup

```bash
npm install
cp .env.example .env   # then fill in the values below
npm run migrate        # create the database tables
npm run dev
```

The site runs at <http://localhost:3000> and the admin at <http://localhost:3000/admin>. The first visit to `/admin` asks you to create the first administrator account. After that, only admins can create more users.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `PAYLOAD_SECRET` | Yes | Long random string used to sign sessions |
| `BLOB_READ_WRITE_TOKEN` | Yes | Vercel Blob token (`vercel_blob_rw_...`) |
| `RESEND_API_KEY` | Yes | Sends booking enquiries to the company inbox |
| `BOOKING_FROM_EMAIL` | No | Sender, e.g. `To Nations Tours <bookings@tonationstours.com>`. Defaults to Resend's test sender |
| `NEXT_PUBLIC_SERVER_URL` | No | Public site URL. Leave empty to use the current domain. Needed only if the admin is served from a different domain from the site |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | Lint the project |
| `npm run migrate` | Apply pending database migrations |
| `npm run migrate:create` | Generate a migration after changing a collection or global |
| `npx payload generate:types` | Regenerate `src/payload-types.ts` |
| `npx tsx scripts/migrate-journal.ts` | One-off import of the original hard-coded journal articles (see below) |

### Importing the original journal articles

The first four Journal articles used to live in code (`src/data/journeys/journal/`). To load them into the CMS:

```bash
npx tsx scripts/migrate-journal.ts --dry-run   # check the conversion only
npx tsx scripts/migrate-journal.ts             # import as drafts
```

Articles are imported as **drafts** so they can be reviewed and published in the admin. Add `--publish` to publish them straight away. The script skips any article whose slug already exists, so it is safe to re-run. Once everything is imported and checked, `src/data/journeys/journal/` can be deleted.

## Project structure

```
src/
  app/
    (frontend)/      Public website pages and the booking API route
    (payload)/       Payload admin and API routes
  collections/       Payload collections (Packages, Destinations, Journal, ...)
  globals/           Payload globals (HomePage, AboutPage, SiteSettings)
  components/        UI components
  lib/               Data helpers (journal queries, preview auth)
  migrations/        Database migrations
  payload.config.ts  Payload configuration
scripts/             One-off content migration scripts
```

## Database changes

When you add or change a field in a collection or global:

1. Run `npm run migrate:create` and commit the generated files in `src/migrations/`.
2. Run `npm run migrate` against each environment (local, preview, production).
3. Run `npx payload generate:types` and commit `src/payload-types.ts`.

## Deployment

The project is designed for Vercel. Add the environment variables above to the project, and run `npm run migrate` against the production database before or as part of a deploy.

## Backups

Database dumps are intentionally **not** stored in this repository, because they can contain customer and account data. Take backups from your database provider (for example `pg_dump`) and store them privately.
