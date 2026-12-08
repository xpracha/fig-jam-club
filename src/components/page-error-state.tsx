"use client";

import { NotFoundState } from "@/components/not-found-state";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

interface PageErrorStateProps {
  /** Re-fetches and re-renders the failed segment (Next's error.js `retry`). */
  retry: () => void;
}

// PageErrorState — "Something went wrong" with Try again, for error.tsx boundaries
export const PageErrorState = ({ retry }: PageErrorStateProps) => (
  <NotFoundState
    badge="Error"
    title="Something went wrong"
    description="We couldn't load this page. It may be a hiccup on our side, so try again in a moment."
    actions={
      <>
        <Button variant="cta" onClick={() => retry()}>
          Try again
        </Button>
        <ButtonLink href="/" variant="outline">
          Back to home
        </ButtonLink>
      </>
    }
  />
);
