import { Controller, useFormContext } from "react-hook-form";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";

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
          render={({ field, fieldState }) => (
            <FieldSet data-invalid={fieldState.invalid}>
              <FieldLegend className="sr-only">Offered instruments</FieldLegend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {instruments.map((instrument) => {
                  const checked = field.value.includes(instrument.id);
                  // A removed instrument can be unticked, not offered again.
                  const disabled =
                    field.disabled || (!instrument.active && !checked);
                  return (
                    <FieldLabel key={instrument.id}>
                      <Field
                        orientation="horizontal"
                        data-invalid={fieldState.invalid}
                        data-disabled={disabled}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(isChecked) =>
                            field.onChange(
                              isChecked
                                ? [...field.value, instrument.id]
                                : field.value.filter(
                                    (id) => id !== instrument.id
                                  )
                            )
                          }
                          onBlur={() => field.onBlur()}
                          disabled={disabled}
                          aria-invalid={fieldState.invalid}
                        />
                        {instrument.name}
                        {instrument.active ? null : (
                          <span className="text-muted-foreground text-xs font-normal">
                            (removed)
                          </span>
                        )}
                      </Field>
                    </FieldLabel>
                  );
                })}
              </div>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </FieldSet>
          )}
        />
      </CardContent>
    </Card>
  );
};
