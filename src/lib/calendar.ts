// YearMonth — a calendar month, month is 1–12
export interface YearMonth {
  year: number;
  month: number;
}

// CalendarDay — one cell of a month grid
export interface CalendarDay {
  /** "YYYY-MM-DD" */
  date: string;
  day: number;
  inMonth: boolean;
}

const DAYS_IN_WEEK = 7;
const MS_IN_DAY = 86_400_000;
const FOUR_DIGITS = /^\d{4}$/u;
const TWO_DIGITS = /^\d{2}$/u;

export const WEEKDAY_LABELS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

const pad = (value: number) => String(value).padStart(2, "0");

const toIsoDate = (utc: Date) =>
  `${utc.getUTCFullYear()}-${pad(utc.getUTCMonth() + 1)}-${pad(utc.getUTCDate())}`;

const monthLabelFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// parseYearMonth — "2026-10" to a YearMonth, null when malformed
export const parseYearMonth = (value: string | undefined): YearMonth | null => {
  const [yearPart = "", monthPart = "", ...rest] = value?.split("-") ?? [];
  if (
    !FOUR_DIGITS.test(yearPart) ||
    !TWO_DIGITS.test(monthPart) ||
    rest.length > 0
  ) {
    return null;
  }
  const month = Number(monthPart);
  return month >= 1 && month <= 12 ? { year: Number(yearPart), month } : null;
};

// formatYearMonth — YearMonth to "2026-10"
export const formatYearMonth = ({ year, month }: YearMonth): string =>
  `${year}-${pad(month)}`;

// formatMonthLabel — YearMonth to "October 2026"
export const formatMonthLabel = ({ year, month }: YearMonth): string =>
  monthLabelFormat.format(new Date(Date.UTC(year, month - 1, 1)));

// addMonths — the month shifted by delta months
export const addMonths = (
  { year, month }: YearMonth,
  delta: number
): YearMonth => {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
};

// toZonedIsoDate — "YYYY-MM-DD" of an instant in a time zone
export const toZonedIsoDate = (
  instant: Date | string,
  timeZone: string
): string =>
  new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  }).format(new Date(instant));

// toZonedYearMonth — calendar month of an instant in a time zone
export const toZonedYearMonth = (
  instant: Date | string,
  timeZone: string
): YearMonth => {
  const [year, month] = toZonedIsoDate(instant, timeZone)
    .split("-")
    .map(Number);
  return { year, month };
};

// getMonthGrid — Monday-first weeks covering the whole month
export const getMonthGrid = ({ year, month }: YearMonth): CalendarDay[][] => {
  const first = Date.UTC(year, month - 1, 1);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leading =
    (new Date(first).getUTCDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK;
  const weekCount = Math.ceil((leading + daysInMonth) / DAYS_IN_WEEK);

  return Array.from({ length: weekCount }, (_row, week) =>
    Array.from({ length: DAYS_IN_WEEK }, (_cell, weekday) => {
      const utc = new Date(
        first + (week * DAYS_IN_WEEK + weekday - leading) * MS_IN_DAY
      );
      return {
        date: toIsoDate(utc),
        day: utc.getUTCDate(),
        inMonth: utc.getUTCMonth() === month - 1,
      };
    })
  );
};
