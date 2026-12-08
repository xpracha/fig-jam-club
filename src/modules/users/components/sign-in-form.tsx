"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

import { signInSchema } from "../schemas";
import type { SignInInput } from "../schemas";

export const SignInForm = () => {
  const router = useRouter();
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: SignInInput) => {
    const { error } = await authClient.signIn.email(values);
    if (error) {
      toast.error(error.message ?? "Could not log in");
      return;
    }
    router.replace("/sessions");
    router.refresh();
  };

  return (
    <form id="sign-in-form" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="login-email">Email</FieldLabel>
              <Input
                {...field}
                id="login-email"
                type="email"
                aria-invalid={fieldState.invalid}
                autoComplete="username"
                spellCheck={false}
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <div className="flex items-baseline justify-between gap-2">
                <FieldLabel htmlFor="login-password">Password</FieldLabel>
                {/* AUTH-2: emails a reset link. */}
                <Link
                  href="/forgot-password"
                  className="text-primary focus-ring rounded-control text-sm font-bold hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                {...field}
                id="login-password"
                aria-invalid={fieldState.invalid}
                autoComplete="current-password"
                enterKeyHint="done"
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <Spinner aria-hidden data-icon="inline-start" />
          ) : null}
          Log in
        </Button>
      </FieldGroup>
    </form>
  );
};
