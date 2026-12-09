"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { renameCategoryAction } from "../actions";
import { CATEGORY_NAME_MAX } from "../constants";
import { renameCategorySchema } from "../schemas";
import type { InstrumentCategory } from "../types";

const formSchema = renameCategorySchema.omit({ id: true });
type RenameValues = z.infer<typeof formSchema>;

interface RenameInstrumentFormProps {
  category: Pick<InstrumentCategory, "id" | "name">;
  onClose: () => void;
}

export const RenameCategoryForm = ({
  category,
  onClose,
}: RenameInstrumentFormProps) => {
  const form = useForm<RenameValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: category.name },
  });
  const inputId = `rename-${category.id}`;

  const onSubmit = async ({ name }: RenameValues) => {
    const result = await renameCategoryAction({ id: category.id, name });
    if (result.ok) {
      toast.success("Renamed");
      onClose();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <form
      id={`${inputId}-form`}
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <Controller
        name="name"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <div className="flex items-center gap-2">
              <Input
                {...field}
                id={inputId}
                aria-label={`New name for ${category.name}`}
                aria-invalid={fieldState.invalid}
                autoComplete="off"
                maxLength={CATEGORY_NAME_MAX}
                required
                // oxlint-disable-next-line jsx-a11y/no-autofocus -- user just asked to rename this row
                autoFocus
                size="sm"
                onKeyDown={(e) => e.key === "Escape" && onClose()}
              />
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={form.formState.isSubmitting}
              >
                Save
              </Button>
            </div>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </form>
  );
};
