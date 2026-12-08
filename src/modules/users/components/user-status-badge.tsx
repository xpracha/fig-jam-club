import { Badge } from "@/components/ui/badge";

import type { AccountStatus } from "../types";

const STATUS_BADGE = {
  PENDING: { label: "Pending", variant: "cta" },
  APPROVED: { label: "Approved", variant: "success" },
} as const satisfies Record<AccountStatus, { label: string; variant: string }>;

export const UserStatusBadge = ({ status }: { status: AccountStatus }) => (
  <Badge variant={STATUS_BADGE[status].variant}>
    {STATUS_BADGE[status].label}
  </Badge>
);
