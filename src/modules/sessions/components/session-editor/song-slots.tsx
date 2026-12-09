"use client";

import { X } from "lucide-react";
import { useFormContext, useFormState, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { NumberStepper } from "@/components/ui/number-stepper";

import { SLOT_CAPACITY_MAX } from "../../constants";
import type { SessionFormInput, SetlistSlotInput } from "../../schemas";
import type { InstrumentCategory } from "../../types";
import { AddSlotDialog } from "./add-slot-dialog";

interface SongSlotsProps {
  /** The song's index in the form's setlist. */
  index: number;
  songTitle: string;
  /** All club instruments, removed ones included. */
  instruments: InstrumentCategory[];
  disabled?: boolean;
}

// SongSlots — one setlist song's slots: capacity, remove and Add slot (JAM-3)
export const SongSlots = ({
  index,
  songTitle,
  instruments,
  disabled = false,
}: SongSlotsProps) => {
  const { control, setValue } = useFormContext<SessionFormInput>();
  const name = `setlist.${index}.slots` as const;
  const slots = useWatch({ control, name }) ?? [];
  const { errors } = useFormState({ control, name });
  const slotErrors = errors.setlist?.[index]?.slots;
  const error = slotErrors?.message ?? slotErrors?.root?.message;

  const byId = new Map(instruments.map((i) => [i.id, i]));
  const options = instruments.filter(
    (i) => i.active && !slots.some((s) => s.categoryId === i.id)
  );

  const change = (next: SetlistSlotInput[]) =>
    setValue(name, next, { shouldDirty: true, shouldValidate: true });

  return (
    <div className="flex flex-col gap-1.5">
      {slots.length === 0 ? (
        <p className="text-muted-foreground text-xs">No slots yet</p>
      ) : (
        <ul
          aria-label={`Slots for ${songTitle}`}
          className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-1.5"
        >
          {slots.map((slot) => {
            const instrument = byId.get(slot.categoryId);
            const label = instrument?.name ?? "Unknown instrument";
            return (
              <li
                key={slot.categoryId}
                className="col-span-3 grid grid-cols-subgrid items-center"
              >
                <span className="flex min-w-0 items-baseline gap-1.5">
                  <span className="truncate text-sm font-semibold">
                    {label}
                  </span>
                  {instrument && !instrument.active ? (
                    <span className="text-muted-foreground text-xs">
                      (removed)
                    </span>
                  ) : null}
                </span>
                {disabled ? (
                  <span className="text-muted-foreground font-mono text-xs">
                    × {slot.capacity}
                  </span>
                ) : (
                  <NumberStepper
                    label={`${label} capacity in ${songTitle}`}
                    value={slot.capacity}
                    min={1}
                    max={SLOT_CAPACITY_MAX}
                    onValueChange={(capacity) =>
                      change(
                        slots.map((s) =>
                          s.categoryId === slot.categoryId
                            ? { ...s, capacity }
                            : s
                        )
                      )
                    }
                  />
                )}
                {disabled ? (
                  <span />
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      change(
                        slots.filter((s) => s.categoryId !== slot.categoryId)
                      )
                    }
                    aria-label={`Remove ${label} slot from ${songTitle}`}
                  >
                    <X aria-hidden />
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {disabled ? null : (
        <div>
          <AddSlotDialog
            songTitle={songTitle}
            options={options}
            onAdd={(slot) => change([...slots, slot])}
          />
        </div>
      )}
      {/* Announced to screen readers when it appears. */}
      <FieldError>{error}</FieldError>
    </div>
  );
};
