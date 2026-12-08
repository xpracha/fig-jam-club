import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { formatFullName } from "../format";
import type { UserRecord } from "../types";
import { DeleteUserButton } from "./delete-user-button";
import { RoleSelect } from "./role-select";
import { UserStatusBadge } from "./user-status-badge";

interface AllUsersTableProps {
  users: UserRecord[];
  currentUserId: string;
  labelledBy: string;
}

export const AllUsersTable = ({
  users,
  currentUserId,
  labelledBy,
}: AllUsersTableProps) => (
  <Table aria-labelledby={labelledBy}>
    <TableHeader>
      <TableRow>
        <TableHead scope="col">Name</TableHead>
        <TableHead scope="col">Email</TableHead>
        <TableHead scope="col">Role</TableHead>
        <TableHead scope="col">Status</TableHead>
        <TableHead scope="col">
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {users.map((user) => (
        <TableRow key={user.id}>
          <TableHead scope="row">{formatFullName(user)}</TableHead>
          <TableCell>{user.email}</TableCell>
          <TableCell>
            <RoleSelect user={user} disabled={user.id === currentUserId} />
          </TableCell>
          <TableCell>
            <UserStatusBadge status={user.status} />
          </TableCell>
          <TableCell className="text-right">
            {/* Their own account goes through the profile (ADM-2). */}
            {user.id === currentUserId ? null : (
              <DeleteUserButton userId={user.id} name={formatFullName(user)} />
            )}
          </TableCell>
        </TableRow>
      ))}
      {users.length === 0 && (
        <TableRow>
          <TableCell colSpan={5}>No users match these filters.</TableCell>
        </TableRow>
      )}
    </TableBody>
  </Table>
);
