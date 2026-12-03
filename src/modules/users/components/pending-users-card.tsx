import { Card, CardHeader, CardTitle } from "@/components/ui/card";

import type { UserRecord } from "../types";
import { PendingUsersTable } from "./pending-users-table";

export const PendingUsersCard = ({ users }: { users: UserRecord[] }) => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2 id="pending-users-title">Pending approval</h2>
      </CardTitle>
    </CardHeader>
    {users.length === 0 ? (
      <p className="text-muted-foreground px-5 pb-5">
        No one is waiting for approval.
      </p>
    ) : (
      <PendingUsersTable users={users} labelledBy="pending-users-title" />
    )}
  </Card>
);
