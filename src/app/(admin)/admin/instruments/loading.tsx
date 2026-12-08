import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const ROW_PLACEHOLDERS = 6;

const TableCardSkeleton = ({
  title,
  columns,
}: {
  title: string;
  columns: [string, string];
}) => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
    </CardHeader>
    <div className="flex gap-3 px-5">
      <Skeleton className="h-11 flex-1" />
      <Skeleton className="h-11 w-28" />
    </div>
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column} scope="col">
              {column}
            </TableHead>
          ))}
          <TableHead scope="col">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: ROW_PLACEHOLDERS }, (_, index) => (
          <TableRow key={index}>
            <TableHead scope="row">
              <SkeletonText className="w-24" />
            </TableHead>
            <TableCell>
              <SkeletonText className="w-16" />
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-2">
                <Skeleton className="h-8 w-14" />
                <Skeleton className="h-8 w-18" />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </Card>
);

const AdminInstrumentsLoadingPage = () => (
  <main
    aria-busy
    className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6"
  >
    <output className="sr-only">Loading instruments…</output>

    <div className="flex max-w-2xl flex-col gap-3">
      <h1 className="type-heading-xl">Instrument inventory</h1>
      <p className="text-muted-foreground">
        Categories are the instruments members can play: each one can become a
        slot on a setlist song. Removing one hides it for new slots and takes it
        off every profile, but past sessions keep it. The club inventory only
        records how many pieces the club owns.
      </p>
    </div>

    <div className="grid items-start gap-6 *:min-w-0 lg:grid-cols-2">
      <TableCardSkeleton title="Categories" columns={["Name", "Used in"]} />
      <TableCardSkeleton
        title="Club inventory"
        columns={["Instrument", "Quantity"]}
      />
    </div>
  </main>
);

export default AdminInstrumentsLoadingPage;
