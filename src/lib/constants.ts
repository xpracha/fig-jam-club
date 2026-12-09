// Constants shared across the whole app.

/** The club's time zone: every date is shown and entered in it. */
export const CLUB_TIME_ZONE = "Europe/Prague";

/** One hour in milliseconds. */
export const HOUR_MS = 60 * 60 * 1000;

/** One day in milliseconds. */
export const DAY_MS = 24 * HOUR_MS;

export const DAYS_IN_WEEK = 7;

/** How long typing must pause before a search runs. */
export const SEARCH_DELAY_MS = 300;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/** The last lines of every email the club sends. */
export const EMAIL_SIGN_OFF = "\n\nFI-g Jam Club";

/** The result of a server action the current user may not run. */
export const UNAUTHORIZED = { ok: false, error: "Unauthorized" } as const;
