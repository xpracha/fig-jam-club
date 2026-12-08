// Database helpers shared by the modules' server code.
import type { db } from "./client";

// Tx — a database transaction
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// escapeLike — the text with its LIKE wildcards escaped, for `escape '\'`
export const escapeLike = (text: string) => text.replaceAll(/[\\%_]/gu, "\\$&");
