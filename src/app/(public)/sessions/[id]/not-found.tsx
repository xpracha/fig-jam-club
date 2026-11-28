import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";

// SessionNotFoundPage — shown when no session matches the id
const SessionNotFoundPage = () => (
  <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
    <Badge variant="punch" raised>
      404 · Off the setlist
    </Badge>
    <h1 className="type-heading-xl">Session not found</h1>
    <p className="type-body text-muted-foreground">
      This jam session doesn&apos;t exist or was removed. Check the calendar for
      upcoming sessions.
    </p>
    <div className="flex flex-wrap justify-center gap-3">
      <ButtonLink href="/sessions" variant="cta">
        See all sessions
      </ButtonLink>
      <ButtonLink href="/" variant="outline">
        Back to home
      </ButtonLink>
    </div>
  </main>
);

export default SessionNotFoundPage;
