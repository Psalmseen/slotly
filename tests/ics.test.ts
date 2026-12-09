import { describe, expect, it } from "vitest";

import { bareAddress, buildIcs } from "@/features/notifications/ics";

const event = {
  bookingId: "abc",
  title: "Cut, wash; dry",
  description: "line one\nline two",
  startsAt: new Date("2026-03-02T10:00:00Z"),
  endsAt: new Date("2026-03-02T10:30:00Z"),
  updatedAt: new Date("2026-03-01T09:00:00Z"),
  organizerEmail: "hello@slotly.example",
  cancelled: false,
};

describe("buildIcs", () => {
  it("writes UTC times and escapes text", () => {
    const file = buildIcs(event);
    expect(file).toContain("DTSTART:20260302T100000Z\r\n");
    expect(file).toContain("DTEND:20260302T103000Z\r\n");
    expect(file).toContain("SUMMARY:Cut\\, wash\\; dry\r\n");
    expect(file).toContain("DESCRIPTION:line one\\nline two\r\n");
  });

  it("keeps the same id and marks a cancellation", () => {
    const file = buildIcs({ ...event, cancelled: true });
    expect(file).toContain("UID:abc@slotly");
    expect(file).toContain("METHOD:CANCEL");
    expect(file).toContain("STATUS:CANCELLED");
  });

  it("folds long lines to 75 bytes without splitting characters", () => {
    const title = "é".repeat(100);
    const file = buildIcs({ ...event, title });
    for (const line of file.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    expect(file.replace(/\r\n /g, "")).toContain(`SUMMARY:${title}`);
  });

  it("reads the address out of a sender", () => {
    expect(bareAddress("Slotly <a@b.example>")).toBe("a@b.example");
    expect(bareAddress("a@b.example")).toBe("a@b.example");
  });
});
