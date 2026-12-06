"use server";

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { canManageInstruments } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

import {
  addInstrumentSchema,
  renameInstrumentSchema,
  setInstrumentActiveSchema,
} from "./schemas";
import {
  addInstrument,
  getInstrument,
  isInstrumentNameTaken,
  renameInstrument,
  setInstrumentActive,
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

export const addInstrumentAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = addInstrumentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  if (await isInstrumentNameTaken(parsed.data.name)) {
    return NAME_TAKEN;
  }

  await addInstrument(parsed.data);
  revalidatePath("/admin/instruments");
  return { ok: true };
};

export const renameInstrumentAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = renameInstrumentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  if (!(await getInstrument(parsed.data.id))) {
    return { ok: false, error: "Instrument not found" };
  }
  if (await isInstrumentNameTaken(parsed.data.name, parsed.data.id)) {
    return NAME_TAKEN;
  }

  await renameInstrument(parsed.data);
  revalidatePath("/admin/instruments");
  return { ok: true };
};

export const setInstrumentActiveAction = async (
  input: unknown
): Promise<ActionResult> => {
  const parsed = setInstrumentActiveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }
  if (!(await isAllowed())) {
    return UNAUTHORIZED;
  }
  if (!(await getInstrument(parsed.data.id))) {
    return { ok: false, error: "Instrument not found" };
  }

  await setInstrumentActive(parsed.data);
  revalidatePath("/admin/instruments");
  revalidatePath("/profile");
  return { ok: true };
};
