import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PENDING_PLACEHOLDERS = 2;
const USER_PLACEHOLDERS = 5;

const PendingUsersSkeleton = () => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>Pending approval</h2>
      </CardTitle>
    </CardHeader>
    <Table>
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
        {Array.from({ length: PENDING_PLACEHOLDERS }, (_, index) => (
          <TableRow key={index}>
            <TableHead scope="row">
              <SkeletonText className="w-36" />
            </TableHead>
            <TableCell>
              <SkeletonText className="w-44" />
            </TableCell>
            <TableCell>
              <SkeletonText className="w-24" />
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-2">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-20" />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </Card>
);

const AllUsersSkeleton = () => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>All users</h2>
      </CardTitle>
      <CardAction>
        <Skeleton className="h-8 w-40" />
      </CardAction>
    </CardHeader>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Name</TableHead>
          <TableHead scope="col">Email</TableHead>
          <TableHead scope="col">Role</TableHead>
          <TableHead scope="col">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: USER_PLACEHOLDERS }, (_, index) => (
          <TableRow key={index}>
            <TableHead scope="row">
              <SkeletonText className="w-36" />
            </TableHead>
            <TableCell>
              <SkeletonText className="w-44" />
            </TableCell>
            <TableCell>
              <Skeleton className="h-9 w-40" />
            </TableCell>
            <TableCell>
              <Skeleton className="h-6 w-20" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </Card>
);

const AdminUsersLoadingPage = () => (
  <main
    aria-busy
    className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6"
  >
    <output className="sr-only">Loading users…</output>

    <div className="flex items-center gap-3">
      <h1 className="type-heading-xl">Users</h1>
      <Skeleton className="h-6 w-44" />
    </div>

    <PendingUsersSkeleton />
    <AllUsersSkeleton />
  </main>
);

export default AdminUsersLoadingPage;
