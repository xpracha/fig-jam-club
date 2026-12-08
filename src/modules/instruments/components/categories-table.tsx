import { TableEmpty } from "@/components/data-table/table-states";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { InstrumentCategoryWithUsage } from "../types";
import { CategoryRow } from "./category-row";

interface InstrumentsTableProps {
  categories: InstrumentCategoryWithUsage[];
  labelledBy: string;
}

export const CategoriesTable = ({
  categories,
  labelledBy,
}: InstrumentsTableProps) => (
  <Table aria-labelledby={labelledBy}>
    <TableHeader>
      <TableRow>
        <TableHead scope="col">Name</TableHead>
        <TableHead scope="col">Used in</TableHead>
        <TableHead scope="col">
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {categories.length === 0 ? (
        <TableEmpty colSpan={3}>
          No instruments yet. Add the first one.
        </TableEmpty>
      ) : null}
      {categories.map((category) => (
        <CategoryRow key={category.id} category={category} />
      ))}
    </TableBody>
  </Table>
);
