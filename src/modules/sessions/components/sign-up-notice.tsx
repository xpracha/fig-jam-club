"use client";

import { ButtonLink } from "@/components/ui/button-link";

import { useSlotSignUp } from "./slot-sign-up-provider";

// SignUpNotice — why the viewer sees no slot buttons
export const SignUpNotice = () => {
  const { access } = useSlotSignUp();

  if (access === "signedOut") {
    return (
      <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
        <ButtonLink href="/login" variant="cta" size="sm">
          Sign in to sign up
        </ButtonLink>
        Members can sign up for a slot or join its substitute queue.
      </p>
    );
  }
  if (access === "guest") {
    return (
      <p className="text-muted-foreground text-sm">
        Your account isn&apos;t approved yet. You can sign up for slots once an
        admin approves it.
      </p>
    );
  }
  return null;
};
