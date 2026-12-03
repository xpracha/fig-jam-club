import { Badge } from "@/components/ui/badge";

import type { SessionState } from "../types";

const STATUS_BADGES: Record<
  SessionState,
  { label: string; variant: "default" | "neutral" | "cta" | "destructive" }
> = {
  DRAFT: { label: "Draft", variant: "cta" },
  SIGNUPS_OPEN: { label: "Sign-ups open", variant: "default" },
  SIGNUPS_CLOSED: { label: "Sign-ups closed", variant: "neutral" },
  FINISHED: { label: "Finished", variant: "neutral" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
};

// SessionStatusBadge — badge naming a session's status
export const SessionStatusBadge = ({ status }: { status: SessionState }) => {
  const { label, variant } = STATUS_BADGES[status];
  return <Badge variant={variant}>{label}</Badge>;
};
