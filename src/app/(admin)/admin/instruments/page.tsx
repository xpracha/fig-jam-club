import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageContainer } from "@/components/page-container";
import { ClubInventory } from "@/modules/instruments/components/club-inventory";
import { InstrumentCategories } from "@/modules/instruments/components/instrument-categories";
import {
  listCategoriesWithUsage,
  listClubInstruments,
} from "@/modules/instruments/server";
import { canManageInstruments } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = {
  title: "Instrument inventory · FI-g Jam Club",
};

export default async function AdminInstrumentsPage() {
  const user = await getCurrentUser();
  if (!(user && canManageInstruments(user.role))) {
    notFound();
  }
  const [categories, inventory] = await Promise.all([
    listCategoriesWithUsage(),
    listClubInstruments(),
  ]);

  return (
    <PageContainer>
      <div className="flex max-w-2xl flex-col gap-3">
        <h1 className="type-heading-xl">Instrument inventory</h1>
        <p className="text-muted-foreground">
          Categories are the instruments members can play: each one can become a
          slot on a setlist song. Removing one hides it for new slots and takes
          it off every profile, but past sessions keep it. The club inventory
          only records how many pieces the club owns.
        </p>
      </div>
      <div className="grid items-start gap-6 *:min-w-0 lg:grid-cols-2">
        <InstrumentCategories categories={categories} />
        <ClubInventory items={inventory} categories={categories} />
      </div>
    </PageContainer>
  );
}
