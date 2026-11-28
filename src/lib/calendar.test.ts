import { describe, expect, it } from "vitest";

import {
  addMonths,
  formatMonthLabel,
  formatYearMonth,
  getMonthGrid,
  parseYearMonth,
  toZonedIsoDate,
  toZonedYearMonth,
} from "./calendar";

const PRAGUE = "Europe/Prague";

const firstAndLast = (grid: ReturnType<typeof getMonthGrid>) => [
  grid[0][0].date,
  grid.at(-1)?.at(-1)?.date,
];

describe("parseYearMonth", () => {
  it("parses a valid month", () => {
    expect(parseYearMonth("2026-10")).toEqual({ year: 2026, month: 10 });
  });

  it.each([
    undefined,
    "",
    "abc",
    "2026-13",
    "2026-00",
    "2026-1",
    "26-10",
    "1e30-10",
    " 202-10",
    "2026-10-01",
  ])("rejects %j", (value) => {
    expect(parseYearMonth(value)).toBeNull();
  });
});

describe("formatYearMonth", () => {
  it("pads the month", () => {
    expect(formatYearMonth({ year: 2026, month: 3 })).toBe("2026-03");
  });

  it("round-trips with parseYearMonth", () => {
    expect(parseYearMonth(formatYearMonth({ year: 2026, month: 11 }))).toEqual({
      year: 2026,
      month: 11,
    });
  });
});

describe("formatMonthLabel", () => {
  it("names the month in English", () => {
    expect(formatMonthLabel({ year: 2026, month: 10 })).toBe("October 2026");
  });
});

describe("addMonths", () => {
  it("moves within a year", () => {
    expect(addMonths({ year: 2026, month: 10 }, 1)).toEqual({
      year: 2026,
      month: 11,
    });
  });

  it("rolls over to the next year", () => {
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({
      year: 2027,
      month: 1,
    });
  });

  it("rolls back to the previous year", () => {
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({
      year: 2025,
      month: 12,
    });
  });

  it("handles deltas over a year", () => {
    expect(addMonths({ year: 2026, month: 10 }, -25)).toEqual({
      year: 2024,
      month: 9,
    });
  });
});

describe("toZonedIsoDate", () => {
  it("uses the day in the given time zone", () => {
    expect(toZonedIsoDate("2026-10-28T23:30:00Z", PRAGUE)).toBe("2026-10-29");
  });

  it("respects offsets in the input", () => {
    expect(toZonedIsoDate("2026-10-28T19:00:00+01:00", PRAGUE)).toBe(
      "2026-10-28"
    );
  });
});

describe("toZonedYearMonth", () => {
  it("moves to the next month across midnight in the time zone", () => {
    expect(toZonedYearMonth("2026-10-31T23:30:00Z", PRAGUE)).toEqual({
      year: 2026,
      month: 11,
    });
  });
});

describe("getMonthGrid", () => {
  it("matches the October 2026 design", () => {
    const grid = getMonthGrid({ year: 2026, month: 10 });
    expect(grid).toHaveLength(5);
    expect(firstAndLast(grid)).toEqual(["2026-09-28", "2026-11-01"]);
    expect(grid[0].slice(0, 4).map((d) => d.inMonth)).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it("starts on the 1st when the month starts on Monday", () => {
    const grid = getMonthGrid({ year: 2026, month: 6 });
    expect(grid[0][0]).toEqual({ date: "2026-06-01", day: 1, inMonth: true });
  });

  it("needs six weeks for a long month starting on Sunday", () => {
    const grid = getMonthGrid({ year: 2026, month: 3 });
    expect(grid).toHaveLength(6);
    expect(firstAndLast(grid)).toEqual(["2026-02-23", "2026-04-05"]);
  });

  it("fits a February starting on Monday in four weeks", () => {
    const grid = getMonthGrid({ year: 2027, month: 2 });
    expect(grid).toHaveLength(4);
    expect(firstAndLast(grid)).toEqual(["2027-02-01", "2027-02-28"]);
  });

  it("includes February 29 in a leap year", () => {
    const days = getMonthGrid({ year: 2028, month: 2 }).flat();
    expect(days.filter((d) => d.inMonth)).toHaveLength(29);
    expect(days.some((d) => d.date === "2028-02-29" && d.inMonth)).toBe(true);
  });

  it("crosses the year boundary", () => {
    const grid = getMonthGrid({ year: 2026, month: 12 });
    expect(grid.at(-1)?.at(-1)?.date).toBe("2027-01-03");
  });

  it("always has seven days per week", () => {
    for (let month = 1; month <= 12; month += 1) {
      for (const week of getMonthGrid({ year: 2026, month })) {
        expect(week).toHaveLength(7);
      }
    }
  });
});
