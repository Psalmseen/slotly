# Slotly

[![CI](https://github.com/Psalmseen/slotly/actions/workflows/ci.yml/badge.svg)](https://github.com/Psalmseen/slotly/actions/workflows/ci.yml)

Appointment booking for a small service business: customers book a time, staff run their day, an
admin manages services and people. Next.js (App Router) for both the UI and the backend, with
PostgreSQL and Drizzle.

![A week in the staff calendar](docs/screenshots/calendar.png)

| Choosing a time                             | All bookings, as admin                    |
| ------------------------------------------- | ----------------------------------------- |
| ![Free times](docs/screenshots/booking.png) | ![Admin list](docs/screenshots/admin.png) |

## What to look at

- **Two people cannot take the same time.** Postgres enforces it
  ([constraint](drizzle/0005_booking_no_overlap.sql)), proved by sending eight requests for one slot
  at once ([test](tests/booking.test.ts)) and by two browsers racing
  ([test](e2e/booking.spec.ts)).
- **Email survives failures.** An outbox written with the booking, retries with backoff, and no
  double sends between parallel workers ([code](src/features/notifications/deliver.ts),
  [tests](tests/notifications.test.ts)).
- **Roles are enforced on the server**, in every query and action, not only in the UI.
- **[Design decisions](docs/decisions.md)**: why, and what each choice costs.

## How it fits together

```mermaid
flowchart LR
  browser[Browser] --> pages[Pages and Server Actions]
  pages -->|check role| services[Feature services]
  services --> db[(PostgreSQL)]
  services -->|same transaction| outbox[(notification outbox)]
  pages -->|after responding| sender[Sender]
  cron[Scheduler, every 15 min] --> sender
  sender --> outbox
  sender --> mail[Resend, or Mailpit locally]
```

## Run it locally

You need Node 22.12 or newer and Docker.

```bash
npm install
cp .env.example .env.local
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3100. http://localhost:3100/api/health reports whether the database is
reachable.

## Accounts and roles

`npm run db:seed` creates these accounts, with the password in `SEED_PASSWORD`:

| Email                  | Role     | Area       |
| ---------------------- | -------- | ---------- |
| `admin@slotly.test`    | admin    | `/admin`   |
| `staff@slotly.test`    | staff    | `/staff`   |
| `customer@slotly.test` | customer | `/account` |

- Anyone who signs up is a customer. A role sent by the client never takes effect.
- `src/proxy.ts` only redirects visitors with no session cookie. The real check is `requireRole`,
  which every page, Server Action and query that needs a role must call.
- For Google sign-in, create an OAuth client with the redirect URI
  `<BETTER_AUTH_URL>/api/auth/callback/google` and set both Google variables.
- New accounts are sent a confirmation link. It is not needed to book, only to be added as staff.
- Password reset links last an hour, and resetting signs out every session.
- In production, sign-in, sign-up and anything that sends email are rate limited per address, with
  the counts kept in Postgres so they hold across server instances.

## Services and schedules

An admin adds services under `/admin/services`, then adds staff under `/admin/staff`. A staff member
is bookable once they have an active service and weekly hours. Staff edit their own hours and time
off at `/staff/schedule`. `npm run db:seed` also creates two services and weekday hours for the demo staff
account.

- Weekly hours are stored as local times in `BUSINESS_TIMEZONE`; time off is stored in UTC.
- Postgres rejects overlapping hours for one person on one day (an exclusion constraint).
- Staff are added by the email of an existing account whose address has been confirmed.
- Set `BUSINESS_TIMEZONE` and `BUSINESS_CURRENCY` (two-decimal currencies only) to suit the business.

## Booking

Anyone can browse `/book`; confirming a time needs a customer account. Customers reschedule and
cancel from `/account`, staff and admins can cancel.

**No double booking.** Postgres enforces it, not application code
([`drizzle/0005_booking_no_overlap.sql`](drizzle/0005_booking_no_overlap.sql)). Checking for a free
slot and then inserting has a race; an exclusion constraint does not. The tests in
[`tests/booking.test.ts`](tests/booking.test.ts) send eight requests for one slot at once and expect
exactly one to succeed.

- Overlapping writes can also deadlock inside the constraint check, so those are retried.
- Adding time off or removing staff locks the staff row, so a booking cannot slip in meanwhile. Both
  are refused while bookings exist.
- Slots start every 15 minutes, need an hour's notice and go up to 60 days ahead.
- A customer can hold five upcoming bookings at once.
- Customers see times in their own time zone; staff and admins see the business's.
- Bookings keep the price and length they were made with. Each change is written to `audit_log`.

## Staff calendar

`/staff` shows a day or a week, with a month picker. Selecting an appointment opens its details,
where staff mark it completed or no-show once it has started, or cancel it beforehand. On small
screens the grid becomes a list. Hours and time off are at `/staff/schedule`.

The view, date and open appointment live in the address, so any screen can be reloaded or shared.

## Email and reminders

Customers get an email when they book, move or cancel, and a reminder a day ahead. Booking, moving
and cancelling emails carry a calendar file; `/account` also offers it as a download.

Locally, every message goes to Mailpit at http://localhost:8035.

**Nothing is lost if sending fails.** Each message is a row in `notification`, written in the same
transaction as the booking change (an outbox). The app sends it right after responding. A scheduled
call to `/api/cron/notifications` sends reminders and retries failures after 1, 5, 30 and 120
minutes, then gives up and keeps the error. Workers claim rows with `for update skip locked`, so
running several at once does not send twice. A crash between sending and recording can repeat a
message; Resend is given an idempotency key to drop the repeat.

To send what is due by hand:

```bash
curl -H "Authorization: Bearer local-development-cron-secret" http://localhost:3100/api/cron/notifications
```

## Demo mode

With `DEMO_MODE=true` the sign-in and home pages offer one-click admin, staff and customer accounts,
and sign-up warns visitors to use made-up details. `POST /api/cron/reset` with the cron secret
**erases every table** and seeds fresh data. Never turn it on where the data matters.

## Checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test            # needs the database running and migrated
npm run build
npm run test:e2e    # after a build; needs the database and Mailpit
```

CI runs all of these on every pull request.

The end-to-end tests use Playwright with your installed Chrome, on port 3200 and a separate
`slotly_e2e` database that they erase. They cover the booking journey and its emails, two people
racing for one slot, access rules, and automated accessibility checks (axe, WCAG 2.1 A and AA) in
light and dark mode. Automated checks find only part of what a screen reader user would.

`npm run screenshots` redraws the images above.

## Layout

```
src/app/        pages and route handlers
src/db/         Drizzle client and schema
src/lib/        shared helpers
src/features/   one folder per feature, (actions, queries, service, schema, components)
drizzle/        SQL migrations
tests/          Vitest
e2e/            Playwright
docs/           decisions and screenshots
```

## Deploy (Vercel and Neon)

1. Push this repository to GitHub.
2. Create a Postgres database on Neon.
3. Import the repository in Vercel and set `DATABASE_URL` (the Neon connection string),
   `BETTER_AUTH_SECRET` (new, random) and `BETTER_AUTH_URL` (the deployed address).
4. Add `RESEND_API_KEY`, `EMAIL_FROM` (an address on a domain verified in Resend) and a random
   `CRON_SECRET`.
5. Deploy. Vercel runs `vercel-build`, which applies migrations before building.
6. For reminders, set the repository variable `APP_URL` and secret `CRON_SECRET` on GitHub. The
   "Send reminders" workflow then calls the app every 15 minutes (GitHub may run it late).
7. For a public demo, set `DEMO_MODE=true` and a new random `SEED_PASSWORD` in Vercel, and the
   GitHub variable `DEMO_MODE=true`. Run the "Reset demo data" workflow once to seed it; it then
   runs every night.

Give preview deployments their own database (a Neon branch). Otherwise a preview build migrates
the production database.

## Roadmap

- [ ] 0. Setup: repository, database, CI, first deploy
- [x] 1. Accounts and roles
- [x] 2. Services, staff, availability and time off
- [x] 3. Booking, rescheduling and cancellation, with no double booking
- [x] 4. Day and week calendar
- [x] 5. Email notifications and reminders
- [x] 6. Rate limits, demo mode, accessibility, end-to-end tests
