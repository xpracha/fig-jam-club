"use client";

import { ListPlus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { NumberStepper } from "@/components/ui/number-stepper";

import { SLOT_CAPACITY_MAX } from "../../constants";
import type { SetlistSlotInput } from "../../schemas";
import type { InstrumentCategory } from "../../types";

interface AddSlotsToAllDialogProps {
  /** Active club instruments. */
  instruments: InstrumentCategory[];
  onAdd: (slots: SetlistSlotInput[]) => void;
  disabled?: boolean;
}

// AddSlotsToAllDialog — "Add slots to all songs" quick action (JAM-10)
export const AddSlotsToAllDialog = ({
  instruments,
  onAdd,
  disabled = false,
}: AddSlotsToAllDialogProps) => {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Map<string, number>>(new Map());

  const changeOpen = (next: boolean) => {
    if (next) {
      setPicked(new Map());
    }
    setOpen(next);
  };

  const toggle = (categoryId: string, checked: boolean) =>
    setPicked((current) => {
      const next = new Map(current);
      if (checked) {
        next.set(categoryId, current.get(categoryId) ?? 1);
      } else {
        next.delete(categoryId);
      }
      return next;
    });

  const resize = (categoryId: string, capacity: number) =>
    setPicked((current) => new Map(current).set(categoryId, capacity));

  const add = () => {
    onAdd(
      instruments
        .filter((i) => picked.has(i.id))
        .map((i) => ({ categoryId: i.id, capacity: picked.get(i.id) ?? 1 }))
    );
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
          />
        }
      >
        <ListPlus aria-hidden data-icon="inline-start" />
        Add slots to all songs
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Add slots to all songs</DialogTitle>
        <DialogDescription>
          Tick the instruments and set how many people can play each. A song
          that already has a slot for an instrument keeps it as it is.
        </DialogDescription>
        <FieldSet>
          <FieldLegend className="sr-only">Instruments</FieldLegend>
          <ul className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
            {instruments.map((instrument) => {
              const capacity = picked.get(instrument.id);
              return (
                <li
                  key={instrument.id}
                  className="col-span-2 grid min-h-8 grid-cols-subgrid items-center"
                >
                  <Field orientation="horizontal" className="min-w-0">
                    <Checkbox
                      id={`slot-all-${instrument.id}`}
                      checked={capacity !== undefined}
                      onCheckedChange={(checked) =>
                        toggle(instrument.id, checked)
                      }
                    />
                    <FieldLabel htmlFor={`slot-all-${instrument.id}`}>
                      <span className="truncate">{instrument.name}</span>
                    </FieldLabel>
                  </Field>
                  {capacity === undefined ? (
                    <span />
                  ) : (
                    <NumberStepper
                      label={`${instrument.name} capacity`}
                      defaultValue={capacity}
                      min={1}
                      max={SLOT_CAPACITY_MAX}
                      onValueChange={(next) => resize(instrument.id, next)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </FieldSet>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="ghost" />}>
            Cancel
          </DialogClose>
          <Button type="button" disabled={picked.size === 0} onClick={add}>
            Add to all songs
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
