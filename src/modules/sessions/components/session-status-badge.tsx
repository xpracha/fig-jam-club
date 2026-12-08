import { Badge } from "@/components/ui/badge";

import type { SessionState } from "../types";

// One map for every session status badge, so a state has one colour
// everywhere: lists, cards, the session page and the editor.
const STATUS_BADGES: Record<
  SessionState,
  {
    short: string;
    long: string;
    variant: "neutral" | "default" | "cta" | "success" | "destructive";
  }
> = {
  DRAFT: {
    short: "Draft",
    long: "Draft · visible to managers only",
    variant: "neutral",
  },
  SIGNUPS_OPEN: {
    short: "Sign-ups open",
    long: "Published · sign-ups open",
    variant: "default",
  },
  SIGNUPS_CLOSED: {
    short: "Sign-ups closed",
    long: "Published · sign-ups closed",
    variant: "cta",
  },
  FINISHED: { short: "Finished", long: "Finished", variant: "success" },
  CANCELLED: { short: "Cancelled", long: "Cancelled", variant: "destructive" },
};

interface SessionStatusBadgeProps {
  status: SessionState;
  /** "short" for lists and cards; "long" says who can see it (editor, managers). */
  variant?: "short" | "long";
  /** Sticker look, for headers. */
  raised?: boolean;
}

// SessionStatusBadge — badge naming a session's status
export const SessionStatusBadge = ({
  status,
  variant = "short",
  raised = false,
}: SessionStatusBadgeProps) => {
  const badge = STATUS_BADGES[status];
  return (
    <Badge variant={badge.variant} raised={raised}>
      {badge[variant]}
    </Badge>
  );
};
