import type { SortDir } from "@/components/data-table/sort";
import { SortableHead } from "@/components/data-table/sortable-head";
import { TableEmpty } from "@/components/data-table/table-states";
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
  sort: string | null;
  dir: SortDir;
}

export const AllUsersTable = ({
  users,
  currentUserId,
  labelledBy,
  sort,
  dir,
}: AllUsersTableProps) => (
  <Table aria-labelledby={labelledBy}>
    <TableHeader>
      <TableRow>
        <SortableHead column="name" sort={sort} dir={dir}>
          Name
        </SortableHead>
        <SortableHead column="email" sort={sort} dir={dir}>
          Email
        </SortableHead>
        <SortableHead column="role" sort={sort} dir={dir}>
          Role
        </SortableHead>
        <SortableHead column="status" sort={sort} dir={dir}>
          Status
        </SortableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {users.length === 0 ? (
        <TableEmpty colSpan={4}>No users match these filters.</TableEmpty>
      ) : null}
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
    </TableBody>
  </Table>
);
