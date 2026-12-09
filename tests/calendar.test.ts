import { describe, expect, it } from "vitest";

import { monthGrid, spanOnDate, visibleDates, visibleHours } from "@/features/calendar/layout";

const zone = "Europe/London";

describe("calendar dates", () => {
  it("shows Monday to Sunday around the chosen day", () => {
    const week = visibleDates("week", "2026-03-01"); // a Sunday
    expect(week[0]).toBe("2026-02-23");
    expect(week[6]).toBe("2026-03-01");
  });

  it("fills the month grid with whole weeks", () => {
    const grid = monthGrid("2026-03-15");
    expect(grid).toHaveLength(42);
    expect(grid[0].date).toBe("2026-02-23");
    expect(grid.filter((cell) => cell.inMonth)).toHaveLength(31);
  });
});

describe("spanOnDate", () => {
  const span = (start: string, end: string, date: string) =>
    spanOnDate(new Date(start), new Date(end), date, zone);

  it("places a booking by local time, summer included", () => {
    expect(span("2026-07-01T08:00:00Z", "2026-07-01T08:30:00Z", "2026-07-01")).toEqual({
      startMinute: 540,
      endMinute: 570,
    });
  });

  it("cuts a range that runs over several days to each day", () => {
    const args = ["2026-03-02T12:00:00Z", "2026-03-04T09:00:00Z"] as const;
    expect(span(...args, "2026-03-02")).toEqual({ startMinute: 720, endMinute: 1440 });
    expect(span(...args, "2026-03-03")).toEqual({ startMinute: 0, endMinute: 1440 });
    expect(span(...args, "2026-03-04")).toEqual({ startMinute: 0, endMinute: 540 });
    expect(span(...args, "2026-03-05")).toBeNull();
  });
});

describe("visibleHours", () => {
  it("defaults to office hours", () => {
    expect(visibleHours([])).toEqual({ from: 9, to: 17 });
  });

  it("widens to fit early and late appointments", () => {
    expect(visibleHours([{ startMinute: 450, endMinute: 1100 }])).toEqual({ from: 7, to: 19 });
  });
});
