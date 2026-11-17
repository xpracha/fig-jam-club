// App code imports auth from here; the guard fails the build if it ends up in a client bundle.
import "server-only";

export { auth } from "./config";
