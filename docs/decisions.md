# Design decisions

Short notes on the choices that shaped Slotly, and what each one costs.

## The database prevents double booking

Checking that a slot is free and then inserting leaves a gap in which someone else can insert. An
[exclusion constraint](../drizzle/0005_booking_no_overlap.sql) rejects any overlapping pair for one
staff member, however the rows arrive.

Cost: it is Postgres-specific, and two clashing inserts can deadlock inside the check, so writes are
retried. Application code still validates working hours, which a constraint cannot express simply.

## Rules that count rows take a lock

A customer may hold five upcoming bookings. Counting then inserting has the same race as above, and
no constraint can say "at most five", so the customer's row is locked first. Time off and staff
removal lock the staff row for the same reason.

## Email goes through an outbox

Sending inside a booking request would lose the message if the provider failed, or send it for a
booking that then rolled back. Instead the message is a row written in the same transaction, sent
after the response and retried by a scheduled call.

I planned to use a job service (Inngest). A table and one protected endpoint do the same work at
this size, with nothing else to sign up for or run. Cost: reminders are only as punctual as the
scheduler, and GitHub's can run late. A queue would be worth it with much more volume.

## Permission is checked where data is read or written

`proxy.ts` only redirects visitors without a session cookie, because a cookie proves nothing. Every
query and Server Action that needs a role calls `requireRole`, and the booking service checks who
owns the booking. "Not found" and "not yours" give the same message.

## Services do not import Next.js

`service.ts` files take a database and plain values. Tests call them against a real Postgres, with a
fixed clock, without starting a server.

## Times

Working hours are local times in the business's time zone, so "09:00" stays 09:00 across daylight
saving changes. Bookings and time off are instants in UTC. Customers see their own zone.

## Not built

Payments, more than one business, calendar sync and SMS. Currencies are assumed to have two decimals.
