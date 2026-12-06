// App code sends email from here; the guard fails the build if it ends up in a client bundle.
import "server-only";

export { sendEmails } from "./send";
export type { Email } from "./send";
