import { NotFoundState } from "@/components/not-found-state";
import { ButtonLink } from "@/components/ui/button-link";
import { PublicHeader } from "@/modules/users/components/app-header";

// NotFoundPage — shown for any URL that matches no route
const NotFoundPage = () => (
  <div className="flex min-h-svh flex-col">
    <PublicHeader />
    <NotFoundState
      title="Page not found"
      description="This page doesn't exist. The link may be broken or the page was moved."
      actions={
        <ButtonLink href="/" variant="cta">
          Back to home
        </ButtonLink>
      }
    />
  </div>
);

export default NotFoundPage;
