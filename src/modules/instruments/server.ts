// Queries and business logic for the instruments module. Server-only: never import this from a client component.
import "server-only";
import { asc, count, eq } from "drizzle-orm";

import {
  countPlayersByInstrument,
  removeInstrumentFromProfiles,
} from "@/modules/users/server";
import { db } from "@/server/db";
import { instrument, slot } from "@/server/db/schema";

import type {
  AddInstrumentInput,
  RenameInstrumentInput,
  SetInstrumentActiveInput,
} from "./schemas";
import type { Instrument, InventoryInstrument } from "./types";

// Instruments with how many setlist slots use them, past sessions included.
const selectInstruments = () =>
  db
    .select({
      id: instrument.id,
      name: instrument.name,
      quantityAvailable: instrument.quantityAvailable,
      active: instrument.active,
      slotCount: count(slot.id),
    })
    .from(instrument)
    .leftJoin(slot, eq(slot.instrumentId, instrument.id))
    .groupBy(instrument.id)
    .$dynamic();

export const listInstruments = async (): Promise<Instrument[]> =>
  await selectInstruments().orderBy(asc(instrument.name));

/** The admin inventory: every instrument with how many profiles list it. */
export const listInventory = async (): Promise<InventoryInstrument[]> => {
  const [instruments, players] = await Promise.all([
    listInstruments(),
    countPlayersByInstrument(),
  ]);
  return instruments.map((i) => ({
    ...i,
    playerCount: players.get(i.id) ?? 0,
  }));
};

/** Instruments that can be offered in a session or picked on a profile (INST-2). */
export const listActiveInstruments = async (): Promise<Instrument[]> =>
  await selectInstruments()
    .where(eq(instrument.active, true))
    .orderBy(asc(instrument.name));

export const getInstrument = async (
  id: string
): Promise<Instrument | undefined> => {
  const [row] = await selectInstruments().where(eq(instrument.id, id));
  return row;
};

/**
 * Names are unique, ignoring case. Compared here rather than in SQL because
 * SQLite's lower() only folds ASCII ("CAJÓN" vs "cajón"); the inventory is small.
 */
export const isInstrumentNameTaken = async (
  name: string,
  exceptId?: string
) => {
  const rows = await db
    .select({ id: instrument.id, name: instrument.name })
    .from(instrument);
  return rows.some(
    (i) => i.id !== exceptId && i.name.toLowerCase() === name.toLowerCase()
  );
};

export const addInstrument = async (
  input: AddInstrumentInput
): Promise<void> => {
  await db.insert(instrument).values(input);
};

export const renameInstrument = async ({
  id,
  name,
}: RenameInstrumentInput): Promise<void> => {
  await db.update(instrument).set({ name }).where(eq(instrument.id, id));
};

/** Hiding an instrument also takes it off every profile; restoring does not put it back. */
export const setInstrumentActive = async ({
  id,
  active,
}: SetInstrumentActiveInput): Promise<void> => {
  await db.update(instrument).set({ active }).where(eq(instrument.id, id));
  if (!active) {
    await removeInstrumentFromProfiles(id);
  }
};
