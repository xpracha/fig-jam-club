"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { PasswordInput } from "@/components/password-input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password";

import { signUpSchema } from "../schemas";
import type { SignUpInput } from "../schemas";

export const SignUpForm = () => {
  const router = useRouter();
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      surname: "",
      email: "",
      password: "",
      termsAccepted: false,
      photoConsent: false,
    },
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

        <Controller
          name="termsAccepted"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field orientation="horizontal" data-invalid={fieldState.invalid}>
              <Checkbox
                id="signup-terms"
                name={field.name}
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked)}
                inputRef={field.ref}
                aria-invalid={fieldState.invalid}
                required
              />
              <FieldContent>
                <FieldLabel htmlFor="signup-terms">
                  I accept the club rules and the privacy notice
                </FieldLabel>
                <FieldDescription>
                  Read the{" "}
                  <Link href="/privacy" target="_blank">
                    privacy notice (opens in a new tab)
                  </Link>
                  .
                </FieldDescription>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </FieldContent>
            </Field>
          )}
        />

        <Controller
          name="photoConsent"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <Checkbox
                id="signup-photo-consent"
                name={field.name}
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked)}
                inputRef={field.ref}
              />
              <FieldContent>
                <FieldLabel htmlFor="signup-photo-consent">
                  I agree to be photographed at jams (optional)
                </FieldLabel>
                <FieldDescription>
                  The club may share the photos on its website and social media.
                </FieldDescription>
              </FieldContent>
            </Field>
          )}
        />

        <Alert variant="info">
          New accounts wait for an admin to approve them. Until then you can
          only edit your profile.
        </Alert>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <Spinner aria-hidden data-icon="inline-start" />
          ) : null}
          Create account
        </Button>
      </FieldGroup>
    </form>
  );
};
