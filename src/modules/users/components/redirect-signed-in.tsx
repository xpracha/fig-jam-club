import { redirect } from "next/navigation";

import { getSignedInUser } from "../server";

// RedirectSignedIn — sends a signed-in visitor away from /login and /signup:
// an approved account to the sessions, a pending one to its waiting page
// (AUTH-3). Renders nothing; put it in a Suspense boundary, as it reads the
// session.
export const RedirectSignedIn = async () => {
  const user = await getSignedInUser();
  if (user) {
    redirect(user.status === "APPROVED" ? "/sessions" : "/waiting");
  }
  return null;
};
