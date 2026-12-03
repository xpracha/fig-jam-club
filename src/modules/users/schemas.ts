// Zod schemas for the users module. Browser-safe: used by forms and by server actions.
import { z } from "zod";

import { ASSIGNABLE_ROLES } from "./types";

const name = z.string().trim().min(1, "Name is required").max(100);
const email = z.email("Enter a valid email address");

export const updateProfileSchema = z.object({
  name,
  email,
  instrumentIds: z
    .array(z.string().min(1))
    .max(20)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Pick each instrument once"
    ),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const reviewUserSchema = z.object({
  userId: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
});

export type ReviewUserInput = z.infer<typeof reviewUserSchema>;

export const assignableRoleSchema = z.enum(ASSIGNABLE_ROLES);

export const roleFilterSchema = z.enum(["all", ...ASSIGNABLE_ROLES]);

export const setUserRoleSchema = z.object({
  userId: z.string().min(1),
  role: assignableRoleSchema,
});

export type SetUserRoleInput = z.infer<typeof setUserRoleSchema>;
