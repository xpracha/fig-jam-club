import { Card } from "@/components/ui/card";

import type { InventoryInstrument } from "../types";
import { AddInstrumentForm } from "./add-instrument-form";
import { InstrumentsTable } from "./instruments-table";

export const InstrumentInventory = ({
  instruments,
}: {
  instruments: InventoryInstrument[];
}) => (
  <Card className="max-w-2xl">
    <AddInstrumentForm />
    <h2 id="instruments-title" className="sr-only">
      Instruments
    </h2>
    <InstrumentsTable
      instruments={instruments}
      labelledBy="instruments-title"
    />
  </Card>
);
