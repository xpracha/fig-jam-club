import { Badge } from "@/components/ui/badge";

import type { SessionStatus } from "../types";

const STATUS_BADGES: Record<
  SessionStatus,
  { label: string; variant: "default" | "neutral" | "cta" | "destructive" }
> = {
  DRAFT: { label: "Draft", variant: "cta" },
  SIGNUPS_OPEN: { label: "Sign-ups open", variant: "default" },
  SIGNUPS_CLOSED: { label: "Sign-ups closed", variant: "neutral" },
  FINISHED: { label: "Finished", variant: "neutral" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
};

// SessionStatusBadge — badge naming a session's status
export const SessionStatusBadge = ({ status }: { status: SessionStatus }) => {
  const { label, variant } = STATUS_BADGES[status];
  return <Badge variant={variant}>{label}</Badge>;
};
