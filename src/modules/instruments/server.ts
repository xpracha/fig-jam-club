// Queries and business logic for the instruments module. Server-only: never import this from a client component.
// The module manages instrument categories (INSTRUMENT_CATEGORY in docs/erd);
// the club's inventory (CLUB_INSTRUMENT) gets its own functions with #91.
import "server-only";
import { asc, count, eq } from "drizzle-orm";

import {
  countPlayersByCategory,
  removeCategoryFromProfiles,
} from "@/modules/users/server";
import { db } from "@/server/db";
import { instrumentCategory, slot } from "@/server/db/schema";

import type {
  AddCategoryInput,
  RenameCategoryInput,
  SetCategoryActiveInput,
} from "./schemas";
import type { InstrumentCategory, InstrumentCategoryWithUsage } from "./types";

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

/** Hiding a category also takes it off every profile; restoring does not put it back. */
export const setCategoryActive = async ({
  id,
  active,
}: SetCategoryActiveInput): Promise<void> => {
  await db
    .update(instrumentCategory)
    .set({ active })
    .where(eq(instrumentCategory.id, id));
  if (!active) {
    await removeCategoryFromProfiles(id);
  }
};
