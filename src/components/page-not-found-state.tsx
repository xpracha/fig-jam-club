import { NotFoundState } from "@/components/not-found-state";
import { ButtonLink } from "@/components/ui/button-link";

// PageNotFoundState — the generic "Page not found" message, without a header
export const PageNotFoundState = () => (
  <NotFoundState
    title="Page not found"
    description="This page doesn't exist. The link may be broken or the page was moved."
    actions={
      <ButtonLink href="/" variant="cta">
        Back to home
      </ButtonLink>
    }
  />
);
