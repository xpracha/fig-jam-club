// All tables, one file per table (auth.ts holds Better Auth's four, generated together).
// The db client imports this to get the typed `db.query` API; add every new table file here.
// oxlint-disable-next-line no-barrel-file -- drizzle needs one module exporting every table
export * from "./auth";
export * from "./instrument-category";
export * from "./club-instrument";
export * from "./member-instrument";
export * from "./song";
export * from "./song-suggestion";
export * from "./song-vote";
export * from "./jam-session";
export * from "./setlist-item";
export * from "./slot";
export * from "./performer-signup";
export * from "./listener-registration";
