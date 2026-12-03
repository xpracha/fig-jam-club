"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";

import { setInstrumentActiveAction } from "../actions";
import type { Instrument } from "../types";
import { RenameInstrumentForm } from "./rename-instrument-form";

export const InstrumentRow = ({ instrument }: { instrument: Instrument }) => {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const close = () => setEditing(false);

  const setActive = (active: boolean) =>
    startTransition(async () => {
      const result = await setInstrumentActiveAction({
        id: instrument.id,
        active,
      });
      if (result.ok) {
        toast.success(`${instrument.name} ${active ? "restored" : "removed"}`);
      } else {
        toast.error(result.error);
      }
    });

  return (
    <TableRow data-state={instrument.active ? undefined : "inactive"}>
      <TableHead scope="row">
        {editing ? (
          <RenameInstrumentForm instrument={instrument} onClose={close} />
        ) : (
          <span className="flex items-center gap-2">
            {instrument.name}
            {!instrument.active && <Badge variant="neutral">Removed</Badge>}
          </span>
        )}
      </TableHead>
      <TableCell>{instrument.quantityAvailable}</TableCell>
      <TableCell>
        {instrument.slotCount} {instrument.active ? "slots" : "past slots"}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-2">
          {!editing && instrument.active && (
            <>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Rename ${instrument.name}`}
                onClick={() => setEditing(true)}
              >
                Rename
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={isPending}
                aria-label={`Remove ${instrument.name}`}
                onClick={() => setActive(false)}
              >
                Remove
              </Button>
            </>
          )}
          {!instrument.active && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isPending}
              aria-label={`Restore ${instrument.name}`}
              onClick={() => setActive(true)}
            >
              Restore
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
};
