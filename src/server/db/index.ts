// App code imports the db from here; the guard fails the build if it ends up in a client bundle.
import "server-only";

export { db } from "./client";
