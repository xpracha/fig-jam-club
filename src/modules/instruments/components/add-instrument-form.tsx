"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { addInstrumentAction } from "../actions";
import {
  addInstrumentSchema,
  INSTRUMENT_NAME_MAX,
  INSTRUMENT_QUANTITY_MAX,
} from "../schemas";
import type { AddInstrumentInput } from "../schemas";

export const AddInstrumentForm = () => {
  const form = useForm<AddInstrumentInput>({
    resolver: zodResolver(addInstrumentSchema),
    defaultValues: { name: "", quantityAvailable: 1 },
  });
  const { isSubmitting } = form.formState;

  const onSubmit = async (values: AddInstrumentInput) => {
    const result = await addInstrumentAction(values);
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
      className="flex items-start gap-3 px-5"
    >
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
              maxLength={INSTRUMENT_NAME_MAX}
              required
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="quantityAvailable"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="w-24 shrink-0">
            <FieldLabel htmlFor="new-instrument-quantity">Quantity</FieldLabel>
            <Input
              {...field}
              id="new-instrument-quantity"
              type="number"
              inputMode="numeric"
              min={1}
              max={INSTRUMENT_QUANTITY_MAX}
              aria-invalid={fieldState.invalid}
              required
              onChange={(e) => field.onChange(e.currentTarget.valueAsNumber)}
              value={Number.isNaN(field.value) ? "" : field.value}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Field className="w-auto shrink-0">
        {/* Keeps the button level with the inputs below their labels. */}
        <FieldLabel aria-hidden className="invisible">
          Add
        </FieldLabel>
        <Button type="submit" className="h-11" disabled={isSubmitting}>
          <Plus aria-hidden />
          Add instrument
        </Button>
      </Field>
    </form>
  );
};
