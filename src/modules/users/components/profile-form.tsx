"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { InstrumentCategory } from "@/modules/instruments/types";

import { updateProfileAction } from "../actions";
import { updateProfileSchema } from "../schemas";
import type { UpdateProfileInput } from "../schemas";

interface ProfileFormProps {
  defaultValues: UpdateProfileInput;
  instruments: Pick<InstrumentCategory, "id" | "name">[];
}

export const ProfileForm = ({
  defaultValues,
  instruments,
}: ProfileFormProps) => {
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues,
    // Next keeps a visited page's form (Activity): show what the server has
    // now (e.g. an instrument an admin hid), but keep fields being edited.
    values: defaultValues,
    resetOptions: { keepDirtyValues: true },
  });
  const { isDirty, isSubmitting } = form.formState;

  const onSubmit = async (values: UpdateProfileInput) => {
    const result = await updateProfileAction(values);
    if (result.ok) {
      toast.success("Profile saved");
      form.reset(values);
    } else {
      toast.error(result.error);
    }
  };

  return (
    <form id="profile-form" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input
                {...field}
                id="profile-name"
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
              <FieldLabel htmlFor="profile-surname">Surname</FieldLabel>
              <Input
                {...field}
                id="profile-surname"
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
              <FieldLabel htmlFor="profile-email">
                Email (used to log in)
              </FieldLabel>
              <Input
                {...field}
                id="profile-email"
                type="email"
                aria-invalid={fieldState.invalid}
                autoComplete="email"
                spellCheck={false}
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="instrumentIds"
          control={form.control}
          render={({ field, fieldState }) => (
            <FieldSet data-invalid={fieldState.invalid}>
              <FieldLegend variant="label">Instruments I play</FieldLegend>
              {/* Named by the fieldset; pressed = an instrument the member plays. */}
              <ToggleGroup
                multiple
                value={field.value}
                onValueChange={(value) => field.onChange(value)}
              >
                {instruments.map((instrument) => (
                  <ToggleGroupItem
                    key={instrument.id}
                    value={instrument.id}
                    aria-invalid={fieldState.invalid}
                  >
                    {field.value.includes(instrument.id) && (
                      <Check aria-hidden data-icon="inline-start" />
                    )}
                    {instrument.name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <FieldDescription>
                Shown next to your name in sign-up lists.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </FieldSet>
          )}
        />

        <Field orientation="horizontal" className="justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={!isDirty || isSubmitting}
            onClick={() => form.reset()}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <Spinner aria-hidden data-icon="inline-start" />
            ) : null}
            Save changes
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
};
