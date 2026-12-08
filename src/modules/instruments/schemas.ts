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
