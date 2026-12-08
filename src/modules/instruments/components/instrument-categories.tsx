import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { InstrumentCategoryWithUsage } from "../types";
import { AddCategoryForm } from "./add-category-form";
import { CategoriesTable } from "./categories-table";

export const InstrumentCategories = ({
  categories,
}: {
  categories: InstrumentCategoryWithUsage[];
}) => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2 id="instruments-title">Categories</h2>
      </CardTitle>
    </CardHeader>
    <CardContent>
      <AddCategoryForm />
    </CardContent>
    <CategoriesTable categories={categories} labelledBy="instruments-title" />
  </Card>
);
