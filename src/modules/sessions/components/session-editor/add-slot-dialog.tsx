"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NumberStepper } from "@/components/ui/number-stepper";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { SLOT_CAPACITY_MAX } from "../../schemas";
import type { SetlistSlotInput } from "../../schemas";
import type { InstrumentCategory } from "../../types";

interface AddSlotDialogProps {
  songTitle: string;
  /** Active instruments the song has no slot for yet. */
  options: InstrumentCategory[];
  onAdd: (slot: SetlistSlotInput) => void;
}

// AddSlotDialog — "Add slot" button with an instrument and capacity picker (JAM-3)
export const AddSlotDialog = ({
  songTitle,
  options,
  onAdd,
}: AddSlotDialogProps) => {
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [capacity, setCapacity] = useState(1);
  const selectId = useId();

  const changeOpen = (next: boolean) => {
    if (next) {
      setCategoryId(options[0]?.id ?? "");
      setCapacity(1);
    }
    setOpen(next);
  };

  const add = () => {
    if (!options.some((o) => o.id === categoryId)) {
      return;
    }
    onAdd({ categoryId, capacity });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={options.length === 0}
            aria-label={`Add slot to ${songTitle}`}
          />
        }
      >
        <Plus aria-hidden data-icon="inline-start" />
        Add slot
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Add slot to {songTitle}</DialogTitle>
        <DialogDescription>
          Pick an instrument and how many people can play it in this song.
        </DialogDescription>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={selectId}>Instrument</Label>
            <Select
              items={options.map((o) => ({ value: o.id, label: o.name }))}
              value={categoryId}
              onValueChange={(value) => setCategoryId(value ?? "")}
            >
              <SelectTrigger id={selectId}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold" aria-hidden>
              Capacity
            </span>
            <NumberStepper
              label="Capacity"
              defaultValue={1}
              min={1}
              max={SLOT_CAPACITY_MAX}
              onValueChange={setCapacity}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={add}>
            Add slot
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
