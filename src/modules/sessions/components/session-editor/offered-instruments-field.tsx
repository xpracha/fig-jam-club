import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";

import type { InstrumentCategory } from "../../types";

interface OfferedInstrumentsFieldProps {
  /** Active club instruments plus removed ones the session already offers. */
  instruments: InstrumentCategory[];
  /** Category ids a newly added song gets a slot for. */
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

/** The slots a song gets when it is added to the setlist, until #92's slot dialogs. */
export const OfferedInstrumentsField = ({
  instruments,
  value,
  onChange,
  disabled: fieldDisabled = false,
}: OfferedInstrumentsFieldProps) => (
  <Card>
    <CardHeader>
      <h2 className="type-heading-md">Offered instruments</h2>
    </CardHeader>
    <CardContent>
      <FieldSet>
        <FieldLegend className="sr-only">Offered instruments</FieldLegend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {instruments.map((instrument) => {
            const checked = value.includes(instrument.id);
            // A removed instrument can be unticked, not offered again.
            const disabled = fieldDisabled || (!instrument.active && !checked);
            return (
              <FieldLabel key={instrument.id}>
                <Field orientation="horizontal" data-disabled={disabled}>
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(isChecked) =>
                      onChange(
                        isChecked
                          ? [...value, instrument.id]
                          : value.filter((id) => id !== instrument.id)
                      )
                    }
                    disabled={disabled}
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
      </FieldSet>
    </CardContent>
  </Card>
);
