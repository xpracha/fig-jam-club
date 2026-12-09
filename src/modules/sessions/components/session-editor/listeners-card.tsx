"use client";

import { useId } from "react";
import { Controller, useFormContext } from "react-hook-form";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { NumberStepper } from "@/components/ui/number-stepper";

import { LISTENER_CAPACITY_MAX } from "../../constants";
import type { SessionFormInput } from "../../schemas";

interface ListenersCardProps {
  /** The saved capacity: who attends and who waits follows from it. */
  savedCapacity: number;
  /** People registered to listen, the waitlist included. */
  registered: number;
  /** A published session shows who attends and who waits (LIST-4). */
  published: boolean;
  disabled?: boolean;
}

// ListenersCard — how many people may come just to listen (LIST-2), set like
// a slot's capacity; not tied to any song
export const ListenersCard = ({
  savedCapacity,
  registered,
  published,
  disabled = false,
}: ListenersCardProps) => {
  const { control } = useFormContext<SessionFormInput>();
  const capacityId = useId();
  const attending = Math.min(registered, savedCapacity);
  const waiting = registered - attending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="listeners-heading">Listeners</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3">
          <Controller
            name="listenerCapacity"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <div className="flex items-center justify-between gap-3">
                  <FieldLabel htmlFor={capacityId}>
                    Listener capacity
                  </FieldLabel>
                  <NumberStepper
                    id={capacityId}
                    label="Listener capacity"
                    aria-invalid={fieldState.invalid}
                    value={field.value}
                    min={0}
                    max={LISTENER_CAPACITY_MAX}
                    disabled={disabled}
                    onValueChange={(value) => field.onChange(value)}
                  />
                </div>
                <FieldDescription>
                  People who come just to listen. 0 means no listeners.
                </FieldDescription>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          {published ? (
            <p className="text-sm">
              <strong>{attending}</strong> attending
              {waiting > 0 ? (
                <>
                  {" · "}
                  <strong>{waiting}</strong> on the waitlist
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
};
