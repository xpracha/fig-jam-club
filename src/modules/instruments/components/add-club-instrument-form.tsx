"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { addClubInstrumentAction } from "../actions";
import { CLUB_INSTRUMENT_QUANTITY_MAX } from "../constants";
import { addClubInstrumentSchema } from "../schemas";
import type { AddClubInstrumentInput } from "../schemas";
import type { InstrumentCategory } from "../types";

interface AddClubInstrumentFormProps {
  /** Active categories that are not in the inventory yet. */
  categories: Pick<InstrumentCategory, "id" | "name">[];
}

export const AddClubInstrumentForm = ({
  categories,
}: AddClubInstrumentFormProps) => {
  const form = useForm<AddClubInstrumentInput>({
    resolver: zodResolver(addClubInstrumentSchema),
    defaultValues: { categoryId: "", quantity: 1 },
  });
  const { isSubmitting } = form.formState;

  const onSubmit = async (values: AddClubInstrumentInput) => {
    const result = await addClubInstrumentAction(values);
    if (result.ok) {
      const name = categories.find((c) => c.id === values.categoryId)?.name;
      toast.success(`${name ?? "Instrument"} added to the inventory`);
      form.reset();
      return;
    }
    if ("fieldErrors" in result) {
      for (const [field, message] of Object.entries(result.fieldErrors)) {
        form.setError(field as keyof AddClubInstrumentInput, { message });
      }
      return;
    }
    toast.error(result.error);
  };

  if (categories.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Every instrument is in the inventory.
      </p>
    );
  }

  return (
    <form
      id="add-club-instrument-form"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex items-start gap-3"
    >
      <Controller
        name="categoryId"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="min-w-0">
            <FieldLabel htmlFor="club-instrument-category">
              Instrument
            </FieldLabel>
            <Select
              items={categories.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              value={field.value === "" ? null : field.value}
              onValueChange={(value) => field.onChange(value ?? "")}
            >
              <SelectTrigger
                id="club-instrument-category"
                ref={field.ref}
                onBlur={() => field.onBlur()}
                aria-invalid={fieldState.invalid}
              >
                <SelectValue placeholder="Pick an instrument" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="quantity"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="w-24 shrink-0">
            <FieldLabel htmlFor="club-instrument-quantity">Quantity</FieldLabel>
            <Input
              {...field}
              id="club-instrument-quantity"
              type="number"
              inputMode="numeric"
              min={1}
              max={CLUB_INSTRUMENT_QUANTITY_MAX}
              aria-invalid={fieldState.invalid}
              required
              value={Number.isNaN(field.value) ? "" : field.value}
              onChange={(e) => field.onChange(e.currentTarget.valueAsNumber)}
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
        <Button type="submit" size="control" disabled={isSubmitting}>
          <Plus aria-hidden data-icon="inline-start" />
          Add
        </Button>
      </Field>
    </form>
  );
};
