"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";

import { setInstrumentActiveAction } from "../actions";
import type { InventoryInstrument } from "../types";
import { RenameInstrumentForm } from "./rename-instrument-form";

const removalWarning = ({ name, playerCount }: InventoryInstrument) => {
  const players =
    playerCount === 1
      ? `1 person has ${name} on their profile.`
      : `${playerCount} people have ${name} on their profile.`;
  const profiles =
    playerCount === 0
      ? ""
      : " Removing it also takes it off their profiles, and restoring it later won't put it back.";
  return `${players}${profiles} Past sessions keep it.`;
};

export const InstrumentRow = ({
  instrument,
}: {
  instrument: InventoryInstrument;
}) => {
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
              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={isPending}
                      aria-label={`Remove ${instrument.name}`}
                    />
                  }
                >
                  Remove
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogTitle>Remove {instrument.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {removalWarning(instrument)}
                  </AlertDialogDescription>
                  <AlertDialogFooter>
                    <AlertDialogClose render={<Button variant="outline" />}>
                      Cancel
                    </AlertDialogClose>
                    <AlertDialogClose
                      render={<Button variant="destructive" />}
                      onClick={() => setActive(false)}
                    >
                      Remove
                    </AlertDialogClose>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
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
