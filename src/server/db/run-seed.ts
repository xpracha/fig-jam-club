// `npm run db:seed`: replaces everything in the local database with the seed
// data (seed.ts), dated from today. Run it after `npm run db:migrate`, and again
// whenever you want a fresh copy; anything entered by hand is deleted.
import "dotenv/config";
import { drizzle } from "drizzle-orm/libsql";

import { databaseCredentials } from "./credentials";
import * as schema from "./schema/index";
import { seed } from "./seed";

if (databaseCredentials.url.startsWith("libsql://")) {
  // The seed is for development; production data is entered in the app.
  throw new Error("Refusing to seed a remote Turso database");
}

await seed(drizzle({ connection: databaseCredentials, schema }));

console.log(`Seeded ${databaseCredentials.url}`);
