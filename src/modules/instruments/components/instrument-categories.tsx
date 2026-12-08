import { Card } from "@/components/ui/card";

import type { InstrumentCategoryWithUsage } from "../types";
import { AddCategoryForm } from "./add-category-form";
import { CategoriesTable } from "./categories-table";

export const InstrumentCategories = ({
  categories,
}: {
  categories: InstrumentCategoryWithUsage[];
}) => (
  <Card className="max-w-2xl">
    <AddCategoryForm />
    <h2 id="instruments-title" className="sr-only">
      Instruments
    </h2>
    <CategoriesTable categories={categories} labelledBy="instruments-title" />
  </Card>
);
