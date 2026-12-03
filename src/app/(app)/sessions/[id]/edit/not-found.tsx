import { NotFoundState } from "@/components/not-found-state";
import { ButtonLink } from "@/components/ui/button-link";

// EditSessionNotFoundPage — shown when the session can't be opened in the editor
const EditSessionNotFoundPage = () => (
  <NotFoundState
    badge="404 · Off the setlist"
    title="Session not found"
    description="There's no session to edit here. It may have been removed, or the link is wrong."
    actions={
      <>
        <ButtonLink href="/sessions" variant="cta">
          See all sessions
        </ButtonLink>
        <ButtonLink href="/" variant="outline">
          Back to home
        </ButtonLink>
      </>
    }
  />
);

export default EditSessionNotFoundPage;
