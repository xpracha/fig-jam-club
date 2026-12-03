import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { InstrumentInventory } from "@/modules/instruments/components/instrument-inventory";
import { listInstruments } from "@/modules/instruments/server";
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
  const instruments = await listInstruments();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <div className="flex max-w-2xl flex-col gap-3">
        <h1 className="type-heading-xl">Instrument inventory</h1>
        <p className="text-muted-foreground">
          Instruments the club has. Each one can become a slot on a setlist
          song. Removed instruments are hidden for new slots and profiles, but
          past sessions keep them.
        </p>
      </div>
      <InstrumentInventory instruments={instruments} />
    </main>
  );
}
