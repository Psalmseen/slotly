# Slotly

Appointment booking for small service businesses. Next.js (App Router) for both the UI and the
backend, with PostgreSQL and Drizzle.

**Status:** Phase 4 (calendar). Email notifications are not built yet.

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
- Email verification and password reset arrive with email sending in Phase 5.

## Services and schedules

An admin adds services under `/admin/services`, then adds staff under `/admin/staff`. A staff member
is bookable once they have an active service and weekly hours. Staff edit their own hours and time
off at `/staff`. `npm run db:seed` also creates two services and weekday hours for the demo staff
account.

- Weekly hours are stored as local times in `BUSINESS_TIMEZONE`; time off is stored in UTC.
- Postgres rejects overlapping hours for one person on one day (an exclusion constraint).
- Staff are added by the email of an existing account. Until email verification arrives in Phase 5,
  confirm the address with the person first.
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
- Customers see times in their own time zone; staff and admins see the business's.
- Bookings keep the price and length they were made with. Each change is written to `audit_log`.

## Staff calendar

`/staff` shows a day or a week, with a month picker. Selecting an appointment opens its details,
where staff mark it completed or no-show once it has started, or cancel it beforehand. On small
screens the grid becomes a list. Hours and time off are at `/staff/schedule`.

The view, date and open appointment live in the address, so any screen can be reloaded or shared.

## Checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test            # needs the database running and migrated
npm run build
```

CI runs all of these on every pull request.

## Layout

```
src/app/        pages and route handlers
src/db/         Drizzle client and schema
src/lib/        shared helpers
src/features/   one folder per feature, from Phase 1 (actions, queries, service, schema, components)
drizzle/        SQL migrations
tests/          Vitest
```

## Deploy (Vercel and Neon)

1. Push this repository to GitHub.
2. Create a Postgres database on Neon.
3. Import the repository in Vercel and set `DATABASE_URL` (the Neon connection string),
   `BETTER_AUTH_SECRET` (new, random) and `BETTER_AUTH_URL` (the deployed address).
4. Deploy. Vercel runs `vercel-build`, which applies migrations before building.

Give preview deployments their own database (a Neon branch). Otherwise a preview build migrates
the production database.

## Roadmap

- [ ] 0. Setup: repository, database, CI, first deploy
- [x] 1. Accounts and roles
- [x] 2. Services, staff, availability and time off
- [x] 3. Booking, rescheduling and cancellation, with no double booking
- [x] 4. Day and week calendar
- [ ] 5. Email notifications and reminders
- [ ] 6. Rate limits, accessibility, end-to-end tests
