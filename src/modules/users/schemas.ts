// Zod schemas for the users module. Browser-safe: used by forms and by server actions.
import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  // Not implemented yet: instruments the member plays (needs the instrument table first).
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
