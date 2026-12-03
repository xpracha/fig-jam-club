import { z } from "zod";

export const INSTRUMENT_NAME_MAX = 50;
export const INSTRUMENT_QUANTITY_MAX = 99;

const name = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(INSTRUMENT_NAME_MAX);

export const addInstrumentSchema = z.object({
  name,
  quantityAvailable: z
    .number({ error: "Enter how many the club has" })
    .int("Enter a whole number")
    .min(1, "The club needs at least 1")
    .max(INSTRUMENT_QUANTITY_MAX),
});

export const renameInstrumentSchema = z.object({
  id: z.string().min(1),
  name,
});

export const setInstrumentActiveSchema = z.object({
  id: z.string().min(1),
  active: z.boolean(),
});

export type AddInstrumentInput = z.infer<typeof addInstrumentSchema>;
export type RenameInstrumentInput = z.infer<typeof renameInstrumentSchema>;
export type SetInstrumentActiveInput = z.infer<
  typeof setInstrumentActiveSchema
>;
