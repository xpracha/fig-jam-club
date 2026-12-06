import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { InventoryInstrument } from "../types";
import { InstrumentRow } from "./instrument-row";

interface InstrumentsTableProps {
  instruments: InventoryInstrument[];
  labelledBy: string;
}

export const InstrumentsTable = ({
  instruments,
  labelledBy,
}: InstrumentsTableProps) => (
  <Table aria-labelledby={labelledBy}>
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
      {instruments.map((instrument) => (
        <InstrumentRow key={instrument.id} instrument={instrument} />
      ))}
    </TableBody>
  </Table>
);
