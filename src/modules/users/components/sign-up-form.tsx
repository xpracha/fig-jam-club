"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { PasswordInput } from "@/components/password-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password";

import { signUpSchema } from "../schemas";
import type { SignUpInput } from "../schemas";

export const SignUpForm = () => {
  const router = useRouter();
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", surname: "", email: "", password: "" },
  });

  const onSubmit = async (values: SignUpInput) => {
    const { error } = await authClient.signUp.email({
      ...values,
      // Where the verification link lands (AUTH-2).
      callbackURL: "/waiting",
    });
    if (error) {
      toast.error(error.message ?? "Could not create the account");
      return;
    }
    toast.success("Account created. Check your email to verify the address.");
    // A new account is always pending (AUTH-3).
    router.replace("/waiting");
    router.refresh();
  };

  return (
    <form id="sign-up-form" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="signup-name">Name</FieldLabel>
              <Input
                {...field}
                id="signup-name"
                aria-invalid={fieldState.invalid}
                autoComplete="given-name"
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="surname"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="signup-surname">Surname</FieldLabel>
              <Input
                {...field}
                id="signup-surname"
                aria-invalid={fieldState.invalid}
                autoComplete="family-name"
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="signup-email">Email</FieldLabel>
              <Input
                {...field}
                id="signup-email"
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
              <FieldLabel htmlFor="signup-password">Password</FieldLabel>
              <PasswordInput
                {...field}
                id="signup-password"
                aria-invalid={fieldState.invalid}
                aria-describedby="signup-password-description"
                autoComplete="new-password"
                enterKeyHint="done"
                minLength={PASSWORD_MIN_LENGTH}
                maxLength={PASSWORD_MAX_LENGTH}
                required
              />
              <FieldDescription id="signup-password-description">
                At least {PASSWORD_MIN_LENGTH} characters.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Alert variant="info">
          New accounts wait for an admin to approve them. Until then you can
          only edit your profile.
        </Alert>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          Create account
        </Button>
      </FieldGroup>
    </form>
  );
};
