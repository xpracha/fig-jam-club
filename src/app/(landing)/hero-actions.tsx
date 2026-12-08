// The landing page's links that depend on who is looking (#108): only an
// approved account is sent to the sessions, everyone else to join or log in.
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button-link";
import { getAccess } from "@/modules/users/server";

// HeroActions — the calls to action: the sessions for approved accounts,
// joining or logging in for everyone else (#108)
export const HeroActions = async () => {
  const access = await getAccess();
  if (access === "approved") {
    return (
      <ButtonLink href="/sessions" variant="cta">
        See upcoming sessions
      </ButtonLink>
    );
  }
  if (access === "pending") {
    return (
      <ButtonLink href="/waiting" variant="cta">
        Waiting for approval
      </ButtonLink>
    );
  }
  return <SignedOutActions />;
};

export const SignedOutActions = () => (
  <>
    <ButtonLink href="/signup" variant="cta">
      Join the club
    </ButtonLink>
    <ButtonLink href="/login" variant="outline">
      Log in
    </ButtonLink>
  </>
);

// CalendarLink — "Open calendar →", for approved accounts only (#108)
export const CalendarLink = async () =>
  (await getAccess()) === "approved" ? (
    <Link
      href="/sessions"
      className="font-heading rounded-control focus-ring inline-flex min-h-11 items-center text-sm font-bold hover:underline"
    >
      Open calendar →
    </Link>
  ) : null;
