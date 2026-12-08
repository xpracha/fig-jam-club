import { NotFoundState } from "@/components/not-found-state";
import { ButtonLink } from "@/components/ui/button-link";

// SessionNotFoundPage — shown when no session matches the id
const SessionNotFoundPage = () => (
  <NotFoundState
    badge="404 · Off the setlist"
    title="Session not found"
    description="This jam session doesn't exist or was removed. Check the calendar for upcoming sessions."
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

export default SessionNotFoundPage;
