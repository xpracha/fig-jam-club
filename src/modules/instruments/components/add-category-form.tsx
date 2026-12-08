"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { addCategoryAction } from "../actions";
import { addCategorySchema, CATEGORY_NAME_MAX } from "../schemas";
import type { AddCategoryInput } from "../schemas";

export const AddCategoryForm = () => {
  const form = useForm<AddCategoryInput>({
    resolver: zodResolver(addCategorySchema),
    defaultValues: { name: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = async (values: AddCategoryInput) => {
    const result = await addCategoryAction(values);
    if (result.ok) {
      toast.success(`${values.name} added`);
      form.reset();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <form
      id="add-instrument-form"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-2 px-5"
    >
      <div className="flex items-end gap-3">
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="new-instrument">New instrument</FieldLabel>
              <Input
                {...field}
                id="new-instrument"
                aria-invalid={fieldState.invalid}
                placeholder="e.g. Trumpet"
                autoComplete="off"
                maxLength={CATEGORY_NAME_MAX}
                required
              />
            </Field>
          )}
        />
        <Button type="submit" className="h-11" disabled={isSubmitting}>
          <Plus aria-hidden />
          Add instrument
        </Button>
      </div>
      {errors.name && <FieldError errors={[errors.name]} />}
    </form>
  );
};
