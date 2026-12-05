// Shared by the db client and drizzle.config.ts, so the app and drizzle-kit always use the same database.
// Locally the Turso dev server (`npm run db:dev`, http://127.0.0.1:8080); on Vercel a
// Turso database (libsql://…) with its auth token. Both come from .env.
// The fallback, a plain SQLite file, keeps builds and CI working without env vars or
// a running server: libSQL checks the URL on import.
export const databaseCredentials = {
  url: process.env.TURSO_DATABASE_URL || "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN || undefined,
};
