-- One staff member's working hours may touch, but never overlap, on the same weekday.
ALTER TABLE "availability_rule" ADD CONSTRAINT "availability_rule_no_overlap"
  EXCLUDE USING gist (
    "staff_id" WITH =,
    "weekday" WITH =,
    int4range("start_minute", "end_minute") WITH &&
  );
