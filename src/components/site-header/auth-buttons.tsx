import { ButtonLink } from "@/components/ui/button-link";

/** Anonymous visitor: entry points to log in or create an account. */
export const AuthButtons = () => (
  <>
    <ButtonLink href="/login" variant="ghost">
      Log in
    </ButtonLink>
    <ButtonLink href="/signup" variant="cta">
      Sign up
    </ButtonLink>
  </>
);
