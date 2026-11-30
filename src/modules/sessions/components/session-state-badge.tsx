import { Badge } from "@/components/ui/badge";

import type { SessionState } from "../types";

const STATE_BADGES: Record<
  SessionState,
  {
    label: string;
    variant: "neutral" | "default" | "cta" | "success" | "destructive";
  }
> = {
  DRAFT: { label: "Draft · visible to managers only", variant: "neutral" },
  SIGNUPS_OPEN: { label: "Published · sign-ups open", variant: "default" },
  SIGNUPS_CLOSED: { label: "Published · sign-ups closed", variant: "cta" },
  FINISHED: { label: "Finished", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
};

export const SessionStateBadge = ({ state }: { state: SessionState }) => (
  <Badge variant={STATE_BADGES[state].variant} raised>
    {STATE_BADGES[state].label}
  </Badge>
);
