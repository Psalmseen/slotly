-- The database, not application code, guarantees one staff member is never double-booked.
-- Ranges include the start and exclude the end, so back-to-back bookings are allowed.
ALTER TABLE "booking" ADD CONSTRAINT "booking_no_overlap"
  EXCLUDE USING gist (
    "staff_id" WITH =,
    tstzrange("starts_at", "blocked_until") WITH &&
  ) WHERE ("status" <> 'cancelled');
