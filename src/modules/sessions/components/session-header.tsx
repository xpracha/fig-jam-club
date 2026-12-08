import { PencilIcon } from "lucide-react";

import { PageBreadcrumbs } from "@/components/page-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";

import { formatSessionDateTime } from "../format";
import type { SessionDetail, SessionState } from "../types";

const statusLabels: Record<SessionState, string> = {
  DRAFT: "Draft",
  SIGNUPS_OPEN: "Published · sign-ups open",
  SIGNUPS_CLOSED: "Sign-ups closed",
  FINISHED: "Finished",
  CANCELLED: "Cancelled",
};

interface SessionHeaderProps {
  session: SessionDetail;
  canEdit?: boolean;
}

// SessionHeader — breadcrumb, title, status, schedule and theme of a jam session
export const SessionHeader = ({
  session,
  canEdit = false,
}: SessionHeaderProps) => {
  const details = [
    session.theme ? `Theme: ${session.theme}.` : null,
    session.description,
  ].filter(Boolean);

  return (
    <header className="flex flex-col gap-3">
      <PageBreadcrumbs
        items={[
          { label: "Sessions", href: "/sessions" },
          { label: session.title },
        ]}
      />

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="type-heading-xl">{session.title}</h1>
        {canEdit && (
          <ButtonLink
            href={`/sessions/${session.id}/edit`}
            variant="outline"
            size="sm"
          >
            <PencilIcon aria-hidden data-icon="inline-start" />
            Edit
          </ButtonLink>
        )}
        <Badge>{statusLabels[session.status]}</Badge>
      </div>

      <p className="text-sm">
        <time dateTime={session.startsAt}>
          {formatSessionDateTime(session.startsAt)}
        </time>
        {" · "}
        {session.venue}
      </p>

      {details.length > 0 && (
        <p className="text-muted-foreground max-w-prose text-sm">
          {details.join(" ")}
        </p>
      )}
    </header>
  );
};
