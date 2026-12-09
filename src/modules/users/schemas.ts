// Zod schemas for the users module. Browser-safe: used by forms and by server actions.
import { z } from "zod";

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/constants";

import { ROLES } from "./types";

const name = z.string().trim().min(1, "Name is required").max(100);
const surname = z.string().trim().min(1, "Surname is required").max(100);
const email = z.email("Enter a valid email address");
const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters`);

export const updateProfileSchema = z.object({
  name,
  surname,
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

export const signUpSchema = z.object({
  name,
  surname,
  email,
  password: newPassword,
  // NFR-5: the terms and the privacy notice must be accepted; being
  // photographed at jams is up to each person. The server checks the terms
  // again (src/server/auth/config.ts).
  termsAccepted: z
    .boolean()
    .refine(
      (accepted) => accepted,
      "Accept the terms and the privacy notice to sign up"
    ),
  photoConsent: z.boolean(),
});

export type SignUpInput = z.infer<typeof signUpSchema>;

export const reviewUserSchema = z.object({
  userId: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
});

export type ReviewUserInput = z.infer<typeof reviewUserSchema>;

export const roleSchema = z.enum(ROLES);

export const setUserRoleSchema = z.object({
  userId: z.string().min(1),
  role: roleSchema,
});

export type SetUserRoleInput = z.infer<typeof setUserRoleSchema>;

export const deleteUserSchema = z.object({ userId: z.string().min(1) });

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export type SignInInput = z.infer<typeof signInSchema>;

// AUTH-2: the forgot-password page asks for the email, the reset link's page
// for the new password twice.
export const forgotPasswordSchema = z.object({ email });

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((values) => values.password === values.confirmPassword, {
    message: "The passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
