import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const INSTRUMENT_PLACEHOLDERS = 6;

const AdminInstrumentsLoadingPage = () => (
  <main
    aria-busy
    className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6"
  >
    <output className="sr-only">Loading instruments…</output>

    <div className="flex max-w-2xl flex-col gap-3">
      <h1 className="type-heading-xl">Instrument inventory</h1>
      <p className="text-muted-foreground">
        Instruments the club has. Each one can become a slot on a setlist song.
        Removed instruments are hidden for new slots and profiles, but past
        sessions keep them.
      </p>
    </div>

    <Card className="max-w-2xl">
      <div className="flex flex-col gap-2 px-5">
        <p className="font-heading text-sm font-bold">New instrument</p>
        <div className="flex gap-3">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 w-24" />
          <Skeleton className="h-11 w-40" />
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Name</TableHead>
            <TableHead scope="col">Quantity</TableHead>
            <TableHead scope="col">Used in</TableHead>
            <TableHead scope="col">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: INSTRUMENT_PLACEHOLDERS }, (_, index) => (
            <TableRow key={index}>
              <TableHead scope="row">
                <SkeletonText className="w-28" />
              </TableHead>
              <TableCell>
                <SkeletonText className="w-6" />
              </TableCell>
              <TableCell>
                <SkeletonText className="w-16" />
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
  </main>
);

export default AdminInstrumentsLoadingPage;
