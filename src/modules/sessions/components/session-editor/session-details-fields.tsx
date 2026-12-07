import { Controller, useFormContext } from "react-hook-form";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { CLUB_TIME_ZONE } from "../../format";
import type { SessionFormInput } from "../../schemas";

/** Title, theme, date, venue, capacity and description (JAM-1). */
export const SessionDetailsFields = () => {
  const { control } = useFormContext<SessionFormInput>();

  return (
    <Card>
      <CardHeader>
        <h2 className="type-heading-md">Session details</h2>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Controller
            name="title"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="title">Title</FieldLabel>
                <Input
                  {...field}
                  id="title"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="theme"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="theme">Theme</FieldLabel>
                <Input
                  {...field}
                  id="theme"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="startsAt"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="startsAt">Date and time</FieldLabel>
                <Input
                  {...field}
                  id="startsAt"
                  type="datetime-local"
                  aria-invalid={fieldState.invalid}
                />
                <FieldDescription>{CLUB_TIME_ZONE} time</FieldDescription>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="venue"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="venue">Venue</FieldLabel>
                <Input
                  {...field}
                  id="venue"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="listenerCapacity"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="listenerCapacity">
                  Listener capacity
                </FieldLabel>
                <Input
                  {...field}
                  id="listenerCapacity"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  aria-invalid={fieldState.invalid}
                  value={Number.isNaN(field.value) ? "" : field.value}
                  onChange={(e) =>
                    field.onChange(e.currentTarget.valueAsNumber)
                  }
                />
                <FieldDescription>
                  People who come just to listen. Room A217 holds max. 40.
                </FieldDescription>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="description"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="description">Description</FieldLabel>
                <Textarea
                  {...field}
                  id="description"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
};
