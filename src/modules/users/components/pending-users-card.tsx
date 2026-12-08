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
    <PendingUsersTable users={users} labelledBy="pending-users-title" />
  </Card>
);
