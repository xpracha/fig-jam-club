"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/constants";

import { resetPasswordSchema } from "../schemas";
import type { ResetPasswordInput } from "../schemas";

// ResetPasswordForm — sets a new password with the token from the emailed
// link (AUTH-2). Better Auth logs the account out everywhere, so it logs in
// again with the new password.
export const ResetPasswordForm = ({ token }: { token: string }) => {
  const router = useRouter();
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = async ({ password }: ResetPasswordInput) => {
    const { error } = await authClient.resetPassword({
      newPassword: password,
      token,
    });
    if (error) {
      toast.error(error.message ?? "Could not reset the password");
      return;
    }
    toast.success("Password changed. Log in with the new one.");
    router.replace("/login");
  };

  return (
    <form
      id="reset-password-form"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <FieldGroup>
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="reset-password">New password</FieldLabel>
              <PasswordInput
                {...field}
                id="reset-password"
                aria-invalid={fieldState.invalid}
                aria-describedby="reset-password-description"
                autoComplete="new-password"
                minLength={PASSWORD_MIN_LENGTH}
                maxLength={PASSWORD_MAX_LENGTH}
                required
              />
              <FieldDescription id="reset-password-description">
                At least {PASSWORD_MIN_LENGTH} characters.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="confirmPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="reset-confirm-password">
                Repeat the new password
              </FieldLabel>
              <PasswordInput
                {...field}
                id="reset-confirm-password"
                aria-invalid={fieldState.invalid}
                autoComplete="new-password"
                enterKeyHint="done"
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Button type="submit" disabled={form.formState.isSubmitting}>
          Set new password
        </Button>
      </FieldGroup>
    </form>
  );
};
