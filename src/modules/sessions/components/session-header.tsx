import { PencilIcon } from "lucide-react";

import { PageBreadcrumbs } from "@/components/page-breadcrumbs";
import { ButtonLink } from "@/components/ui/button-link";

import { formatSessionDateTime } from "../format";
import { sessionEditHref } from "../routes";
import type { SessionDetail } from "../types";
import { SessionStatusBadge } from "./session-status-badge";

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
            href={sessionEditHref(session.id)}
            variant="outline"
            size="sm"
          >
            <PencilIcon aria-hidden data-icon="inline-start" />
            Edit
          </ButtonLink>
        )}
        <SessionStatusBadge status={session.status} variant="long" />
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
