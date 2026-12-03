import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { formatDate } from "../format";
import type { UserRecord } from "../types";
import { ReviewButtons } from "./review-buttons";

interface PendingUsersTableProps {
  users: UserRecord[];
  labelledBy: string;
}

export const PendingUsersTable = ({
  users,
  labelledBy,
}: PendingUsersTableProps) => (
  <Table aria-labelledby={labelledBy}>
    <TableHeader>
      <TableRow>
        <TableHead scope="col">Name</TableHead>
        <TableHead scope="col">Email</TableHead>
        <TableHead scope="col">Registered</TableHead>
        <TableHead scope="col">
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {users.map((user) => (
        <TableRow key={user.id}>
          <TableHead scope="row">{user.name}</TableHead>
          <TableCell>{user.email}</TableCell>
          <TableCell>{formatDate(user.createdAt)}</TableCell>
          <TableCell>
            <ReviewButtons userId={user.id} name={user.name} />
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);
