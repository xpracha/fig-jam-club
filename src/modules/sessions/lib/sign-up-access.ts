import { canSignUp } from "@/modules/users/permissions";
import type { Role } from "@/modules/users/types";

import type { SessionState } from "../types";

/** What the viewer may do with slots: act, sign in first, or nothing. */
export type SignUpAccess = "allowed" | "signedOut" | "closed";

// getSignUpAccess — the viewer's sign-up access to a session (SIGN-1, SIGN-2)
export const getSignUpAccess = (
  role: Role | undefined,
  status: SessionState
): SignUpAccess => {
  if (status !== "SIGNUPS_OPEN") {
    return "closed";
  }
  // A pending account never gets here: it sees only the waiting page (AUTH-3).
  return canSignUp(role) ? "allowed" : "signedOut";
};
