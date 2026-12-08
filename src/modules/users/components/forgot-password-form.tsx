"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

import { forgotPasswordSchema } from "../schemas";
import type { ForgotPasswordInput } from "../schemas";

// ForgotPasswordForm — asks Better Auth to email a reset link (AUTH-2). The
// reply is the same whether the account exists or not, so nobody can probe
// which emails are members.
export const ForgotPasswordForm = () => {
  const [sentTo, setSentTo] = useState<string>();
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async ({ email }: ForgotPasswordInput) => {
    const { error } = await authClient.requestPasswordReset({
      email,
      // The emailed link lands here with ?token=… or ?error=INVALID_TOKEN.
      redirectTo: "/reset-password",
    });
    if (error) {
      toast.error(error.message ?? "Could not send the reset link");
      return;
    }
    setSentTo(email);
  };

  if (sentTo) {
    return (
      <Alert variant="success">
        If an account uses {sentTo}, we sent it a link to reset the password.
        Check your inbox.
      </Alert>
    );
  }

  return (
    <form
      id="forgot-password-form"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <FieldGroup>
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
              <Input
                {...field}
                id="forgot-email"
                type="email"
                aria-invalid={fieldState.invalid}
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="send"
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Button type="submit" disabled={form.formState.isSubmitting}>
          Send reset link
        </Button>
      </FieldGroup>
    </form>
  );
};
