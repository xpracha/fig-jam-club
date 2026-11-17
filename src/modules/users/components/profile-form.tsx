"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";

import { updateProfileAction } from "../actions";
import { updateProfileSchema } from "../schemas";
import type { UpdateProfileInput } from "../schemas";

interface ProfileFormProps {
  defaultValues: UpdateProfileInput;
}

// Not implemented yet: show the result with a toast (sonner) and handle errors.
const onSubmit = async (values: UpdateProfileInput) => {
  await updateProfileAction(values);
};

export const ProfileForm = ({ defaultValues }: ProfileFormProps) => {
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues,
  });

  // Not implemented yet: name field (shadcn Input + Field components).
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        Save
      </Button>
    </form>
  );
};
