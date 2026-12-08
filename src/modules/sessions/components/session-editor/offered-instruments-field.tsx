import { Controller, useFormContext } from "react-hook-form";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

import type { SessionFormInput } from "../../schemas";
import type { InstrumentCategory } from "../../types";

interface OfferedInstrumentsFieldProps {
  /** Active club instruments plus removed ones the session already offers. */
  instruments: InstrumentCategory[];
}

/** Which club instruments members can sign up with in this session. */
export const OfferedInstrumentsField = ({
  instruments,
}: OfferedInstrumentsFieldProps) => {
  const { control } = useFormContext<SessionFormInput>();

  return (
    <Card>
      <CardHeader>
        <h2 className="type-heading-md">Offered instruments</h2>
      </CardHeader>
      <CardContent>
        <Controller
          control={control}
          name="instrumentIds"
          render={({ field, fieldState }) => {
            const toggle = (id: string, checked: boolean) =>
              field.onChange(
                checked
                  ? [...field.value, id]
                  : field.value.filter((v) => v !== id)
              );

            return (
              <fieldset
                aria-describedby={
                  fieldState.error ? "instrumentIds-error" : undefined
                }
                className="flex flex-col gap-3"
              >
                <legend className="sr-only">Offered instruments</legend>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {instruments.map((instrument) => (
                    <li key={instrument.id}>
                      {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- Base UI checkbox renders a button inside the label */}
                      <label className="rounded-control edge border-border has-data-checked:bg-primary-soft flex cursor-pointer items-center gap-2 px-3 py-2 text-sm font-semibold">
                        <Checkbox
                          checked={field.value.includes(instrument.id)}
                          onCheckedChange={(checked) =>
                            toggle(instrument.id, checked)
                          }
                          onBlur={() => field.onBlur()}
                          // A removed instrument can be unticked, not offered again.
                          disabled={
                            field.disabled ||
                            (!instrument.active &&
                              !field.value.includes(instrument.id))
                          }
                        />
                        {instrument.name}
                        {instrument.active ? null : (
                          <span className="text-muted-foreground text-xs font-normal">
                            (removed)
                          </span>
                        )}
                      </label>
                    </li>
                  ))}
                </ul>
                {fieldState.error ? (
                  <p
                    id="instrumentIds-error"
                    className="text-destructive text-xs font-semibold"
                  >
                    {fieldState.error.message}
                  </p>
                ) : null}
              </fieldset>
            );
          }}
        />
      </CardContent>
    </Card>
  );
};
