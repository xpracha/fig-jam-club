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
        </TableRow>
      ))}
      {users.length === 0 && (
        <TableRow>
          <TableCell colSpan={4}>No users match these filters.</TableCell>
        </TableRow>
      )}
    </TableBody>
  </Table>
);
