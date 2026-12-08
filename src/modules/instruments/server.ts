// Queries and business logic for the instruments module. Server-only: never import this from a client component.
// The module manages instrument categories (INSTRUMENT_CATEGORY in docs/erd)
// and the club's inventory of them (CLUB_INSTRUMENT, INST-3).
import "server-only";
import { asc, count, eq } from "drizzle-orm";

import {
  countPlayersByCategory,
  removeCategoryFromProfiles,
} from "@/modules/users/server";
import { db } from "@/server/db";
import { clubInstrument, instrumentCategory, slot } from "@/server/db/schema";

import type {
  AddCategoryInput,
  AddClubInstrumentInput,
  RenameCategoryInput,
  SetCategoryActiveInput,
  SetClubInstrumentQuantityInput,
} from "./schemas";
import type {
  ClubInstrument,
  InstrumentCategory,
  InstrumentCategoryWithUsage,
} from "./types";

// Categories with how many setlist slots use them, past sessions included.
const selectCategories = () =>
  db
    .select({
      id: instrumentCategory.id,
      name: instrumentCategory.name,
      active: instrumentCategory.active,
      slotCount: count(slot.id),
    })
    .from(instrumentCategory)
    .leftJoin(slot, eq(slot.categoryId, instrumentCategory.id))
    .groupBy(instrumentCategory.id)
    .$dynamic();

export const listCategories = async (): Promise<InstrumentCategory[]> =>
  await selectCategories().orderBy(asc(instrumentCategory.name));

/** The admin page: every category with how many profiles list it. */
export const listCategoriesWithUsage = async (): Promise<
  InstrumentCategoryWithUsage[]
> => {
  const [categories, players] = await Promise.all([
    listCategories(),
    countPlayersByCategory(),
  ]);
  return categories.map((category) => ({
    ...category,
    playerCount: players.get(category.id) ?? 0,
  }));
};

/** Categories that can be offered in a session or picked on a profile (INST-2). */
export const listActiveCategories = async (): Promise<InstrumentCategory[]> =>
  await selectCategories()
    .where(eq(instrumentCategory.active, true))
    .orderBy(asc(instrumentCategory.name));

export const getCategory = async (
  id: string
): Promise<InstrumentCategory | undefined> => {
  const [row] = await selectCategories().where(eq(instrumentCategory.id, id));
  return row;
};

/**
 * Names are unique, ignoring case. Compared here rather than in SQL because
 * SQLite's lower() only folds ASCII ("CAJÓN" vs "cajón"); there are few categories.
 */
export const isCategoryNameTaken = async (name: string, exceptId?: string) => {
  const rows = await db
    .select({ id: instrumentCategory.id, name: instrumentCategory.name })
    .from(instrumentCategory);
  return rows.some(
    (category) =>
      category.id !== exceptId &&
      category.name.toLowerCase() === name.toLowerCase()
  );
};

export const addCategory = async (input: AddCategoryInput): Promise<void> => {
  await db.insert(instrumentCategory).values(input);
};

export const renameCategory = async ({
  id,
  name,
}: RenameCategoryInput): Promise<void> => {
  await db
    .update(instrumentCategory)
    .set({ name })
    .where(eq(instrumentCategory.id, id));
};

/**
 * Hiding a category also takes it off every profile; restoring does not put
 * it back. One transaction, so a hidden category never stays on a profile
 * (INST-2, NFR-3).
 */
export const setCategoryActive = async ({
  id,
  active,
}: SetCategoryActiveInput): Promise<void> => {
  await db.transaction(async (tx) => {
    await tx
      .update(instrumentCategory)
      .set({ active })
      .where(eq(instrumentCategory.id, id));
    if (!active) {
      await removeCategoryFromProfiles(tx, id);
    }
  });
};

const selectClubInstruments = () =>
  db
    .select({
      id: clubInstrument.id,
      categoryId: clubInstrument.categoryId,
      name: instrumentCategory.name,
      active: instrumentCategory.active,
      quantity: clubInstrument.quantity,
    })
    .from(clubInstrument)
    .innerJoin(
      instrumentCategory,
      eq(instrumentCategory.id, clubInstrument.categoryId)
    )
    .$dynamic();

/** The club's inventory, by instrument name. Informational: it limits no slots. */
export const listClubInstruments = async (): Promise<ClubInstrument[]> =>
  await selectClubInstruments().orderBy(asc(instrumentCategory.name));

export const getClubInstrument = async (
  id: string
): Promise<ClubInstrument | undefined> => {
  const [row] = await selectClubInstruments().where(eq(clubInstrument.id, id));
  return row;
};

export const isCategoryInInventory = async (categoryId: string) => {
  const row = await db.query.clubInstrument.findFirst({
    columns: { id: true },
    where: eq(clubInstrument.categoryId, categoryId),
  });
  return row !== undefined;
};

/** The check above can race another admin; the unique index has the final word. */
export const isInventoryDuplicate = (error: unknown) =>
  error instanceof Error &&
  error.cause instanceof Error &&
  error.cause.message.includes(
    "UNIQUE constraint failed: club_instrument.category_id"
  );

export const addClubInstrument = async (
  input: AddClubInstrumentInput
): Promise<void> => {
  await db.insert(clubInstrument).values(input);
};

export const setClubInstrumentQuantity = async ({
  id,
  quantity,
}: SetClubInstrumentQuantityInput): Promise<void> => {
  await db
    .update(clubInstrument)
    .set({ quantity })
    .where(eq(clubInstrument.id, id));
};

/** Only the inventory row: profiles, sessions and slots use the category, not this. */
export const removeClubInstrument = async (id: string): Promise<void> => {
  await db.delete(clubInstrument).where(eq(clubInstrument.id, id));
};
