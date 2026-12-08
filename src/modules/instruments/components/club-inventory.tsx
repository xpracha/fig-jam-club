import { TableEmpty } from "@/components/data-table/table-states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { ClubInstrument, InstrumentCategory } from "../types";
import { AddClubInstrumentForm } from "./add-club-instrument-form";
import { ClubInstrumentRow } from "./club-instrument-row";

interface ClubInventoryProps {
  items: ClubInstrument[];
  categories: InstrumentCategory[];
}

/** How many pieces of each instrument the club owns (INST-3). */
export const ClubInventory = ({ items, categories }: ClubInventoryProps) => {
  const owned = new Set(items.map((item) => item.categoryId));
  const addable = categories.filter((c) => c.active && !owned.has(c.id));

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="club-inventory-title">Club inventory</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <AddClubInstrumentForm categories={addable} />
      </CardContent>
      <Table aria-labelledby="club-inventory-title">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Instrument</TableHead>
            <TableHead scope="col">Quantity</TableHead>
            <TableHead scope="col">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableEmpty colSpan={3}>
              The club owns no instruments yet.
            </TableEmpty>
          ) : null}
          {items.map((item) => (
            <ClubInstrumentRow key={item.id} item={item} />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
};
