"use server";

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { canManageInstruments } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

import {
  addCategorySchema,
  addClubInstrumentSchema,
  removeClubInstrumentSchema,
  renameCategorySchema,
  setCategoryActiveSchema,
  setClubInstrumentQuantitySchema,
} from "./schemas";
import type { AddClubInstrumentInput } from "./schemas";
import {
  addCategory,
  addClubInstrument,
  getCategory,
  getClubInstrument,
  isCategoryInInventory,
  isCategoryNameTaken,
  isInventoryDuplicate,
  removeClubInstrument,
  renameCategory,
  setCategoryActive,
  setClubInstrumentQuantity,
} from "./server";

/** A refused inventory form says which field to mark. */
export type InventoryActionResult =
  | ActionResult
  | {
      ok: false;
      error: string;
      fieldErrors: Partial<Record<keyof AddClubInstrumentInput, string>>;
    };

const UNAUTHORIZED = { ok: false, error: "Unauthorized" } as const;
const NAME_TAKEN = {
  ok: false,
  error: "An instrument with this name already exists",
} as const;

const isAllowed = async () => {
  const user = await getCurrentUser();
  return Boolean(user && canManageInstruments(user.role));
};

export const addCategoryAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = addCategorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  if (await isCategoryNameTaken(parsed.data.name)) {
    return NAME_TAKEN;
  }

  await addCategory(parsed.data);
  revalidatePath("/admin/instruments");
  return { ok: true };
};

export const renameCategoryAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = renameCategorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  if (!(await getCategory(parsed.data.id))) {
    return { ok: false, error: "Instrument not found" };
  }
  if (await isCategoryNameTaken(parsed.data.name, parsed.data.id)) {
    return NAME_TAKEN;
  }

  await renameCategory(parsed.data);
  revalidatePath("/admin/instruments");
  return { ok: true };
};

export const setCategoryActiveAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = setCategoryActiveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  if (!(await getCategory(parsed.data.id))) {
    return { ok: false, error: "Instrument not found" };
  }

  await setCategoryActive(parsed.data);
  revalidatePath("/admin/instruments");
  revalidatePath("/profile");
  return { ok: true };
};

const fieldError = (
  field: keyof AddClubInstrumentInput,
  error: string
): InventoryActionResult => ({
  ok: false,
  error,
  fieldErrors: { [field]: error },
});

const invalidInput = (issues: { path: PropertyKey[]; message: string }[]) => {
  const [issue] = issues;
  const field = issue?.path[0];
  return field === "categoryId" || field === "quantity"
    ? fieldError(field, issue?.message ?? "Invalid input")
    : ({ ok: false, error: "Invalid input" } as const);
};

const ALREADY_IN_INVENTORY = "This instrument is already in the inventory";

export const addClubInstrumentAction = async (
  input: unknown
): Promise<InventoryActionResult> => {
  const parsed = addClubInstrumentSchema.safeParse(input);
  if (!parsed.success) {
    return invalidInput(parsed.error.issues);
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  const category = await getCategory(parsed.data.categoryId);
  if (!category?.active) {
    return fieldError("categoryId", "Pick an instrument from the list");
  }
  if (await isCategoryInInventory(category.id)) {
    return fieldError("categoryId", ALREADY_IN_INVENTORY);
  }

  try {
    await addClubInstrument(parsed.data);
  } catch (error) {
    if (isInventoryDuplicate(error)) {
      return fieldError("categoryId", ALREADY_IN_INVENTORY);
    }
    throw error;
  }
  revalidatePath("/admin/instruments");
  return { ok: true };
};

export const setClubInstrumentQuantityAction = async (
  input: unknown
): Promise<InventoryActionResult> => {
  const parsed = setClubInstrumentQuantitySchema.safeParse(input);
  if (!parsed.success) {
    return invalidInput(parsed.error.issues);
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  if (!(await getClubInstrument(parsed.data.id))) {
    return { ok: false, error: "This instrument is not in the inventory" };
  }

  await setClubInstrumentQuantity(parsed.data);
  revalidatePath("/admin/instruments");
  return { ok: true };
};

export const removeClubInstrumentAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = removeClubInstrumentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  if (!(await getClubInstrument(parsed.data.id))) {
    return { ok: false, error: "This instrument is not in the inventory" };
  }

  await removeClubInstrument(parsed.data.id);
  revalidatePath("/admin/instruments");
  return { ok: true };
};
