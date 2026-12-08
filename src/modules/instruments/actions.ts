"use server";

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { canManageInstruments } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

import {
  addCategorySchema,
  renameCategorySchema,
  setCategoryActiveSchema,
} from "./schemas";
import {
  addCategory,
  getCategory,
  isCategoryNameTaken,
  renameCategory,
  setCategoryActive,
} from "./server";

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
