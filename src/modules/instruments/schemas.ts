import { z } from "zod";

export const CATEGORY_NAME_MAX = 50;

const name = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(CATEGORY_NAME_MAX);

export const addCategorySchema = z.object({ name });

export const renameCategorySchema = z.object({
  id: z.string().min(1),
  name,
});

export const setCategoryActiveSchema = z.object({
  id: z.string().min(1),
  active: z.boolean(),
});

export type AddCategoryInput = z.infer<typeof addCategorySchema>;
export type RenameCategoryInput = z.infer<typeof renameCategorySchema>;
export type SetCategoryActiveInput = z.infer<typeof setCategoryActiveSchema>;

export const CLUB_INSTRUMENT_QUANTITY_MAX = 99;

const quantity = z
  .number({ error: "Enter a number" })
  .int("Enter a whole number")
  .min(1, "The club needs at least 1")
  .max(CLUB_INSTRUMENT_QUANTITY_MAX);

export const addClubInstrumentSchema = z.object({
  categoryId: z.string().min(1, "Pick an instrument"),
  quantity,
});

export const setClubInstrumentQuantitySchema = z.object({
  id: z.string().min(1),
  quantity,
});

export const removeClubInstrumentSchema = z.object({
  id: z.string().min(1),
});

export type AddClubInstrumentInput = z.infer<typeof addClubInstrumentSchema>;
export type SetClubInstrumentQuantityInput = z.infer<
  typeof setClubInstrumentQuantitySchema
>;
