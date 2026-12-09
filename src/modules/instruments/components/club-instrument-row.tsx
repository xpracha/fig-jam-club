"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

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
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";

import {
  removeClubInstrumentAction,
  setClubInstrumentQuantityAction,
} from "../actions";
import { CLUB_INSTRUMENT_QUANTITY_MAX } from "../constants";
import { setClubInstrumentQuantitySchema } from "../schemas";
import type { ClubInstrument } from "../types";

const quantitySchema = setClubInstrumentQuantitySchema.omit({ id: true });
type QuantityValues = z.infer<typeof quantitySchema>;

export const ClubInstrumentRow = ({ item }: { item: ClubInstrument }) => {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const form = useForm<QuantityValues>({
    resolver: zodResolver(quantitySchema),
    defaultValues: { quantity: item.quantity },
  });
  // The input and the buttons sit in different cells, linked by the form id.
  const formId = `quantity-${item.id}-form`;

  const close = () => {
    form.reset({ quantity: item.quantity });
    setEditing(false);
  };

  const onSubmit = async ({ quantity }: QuantityValues) => {
    const result = await setClubInstrumentQuantityAction({
      id: item.id,
      quantity,
    });
    if (result.ok) {
      toast.success(`${item.name}: ${quantity}`);
      form.reset({ quantity });
      setEditing(false);
      return;
    }
    if ("fieldErrors" in result && result.fieldErrors.quantity) {
      form.setError("quantity", { message: result.fieldErrors.quantity });
      return;
    }
    toast.error(result.error);
  };

  const remove = () =>
    startTransition(async () => {
      const result = await removeClubInstrumentAction({ id: item.id });
      if (result.ok) {
        toast.success(`${item.name} removed from the inventory`);
      } else {
        toast.error(result.error);
      }
    });

  return (
    <TableRow>
      <TableHead scope="row">
        <span className="flex items-center gap-2">
          {item.name}
          {!item.active && <Badge variant="neutral">Removed</Badge>}
        </span>
      </TableHead>
      <TableCell>
        {editing ? (
          <Controller
            name="quantity"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <Input
                  {...field}
                  form={formId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={CLUB_INSTRUMENT_QUANTITY_MAX}
                  aria-label={`How many ${item.name} the club owns`}
                  aria-invalid={fieldState.invalid}
                  required
                  // oxlint-disable-next-line jsx-a11y/no-autofocus -- user just asked to edit this row
                  autoFocus
                  size="sm"
                  className="w-20"
                  value={Number.isNaN(field.value) ? "" : field.value}
                  onChange={(e) =>
                    field.onChange(e.currentTarget.valueAsNumber)
                  }
                  onKeyDown={(e) => e.key === "Escape" && close()}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        ) : (
          item.quantity
        )}
      </TableCell>
      <TableCell>
        {editing ? (
          <form
            id={formId}
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex justify-end gap-2"
          >
            <Button type="button" variant="ghost" size="sm" onClick={close}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={form.formState.isSubmitting}
            >
              Save
            </Button>
          </form>
        ) : (
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Change quantity of ${item.name}`}
              onClick={() => setEditing(true)}
            >
              Edit
            </Button>
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={isPending}
                    aria-label={`Remove ${item.name} from the inventory`}
                  />
                }
              >
                Remove
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>
                  Remove {item.name} from the inventory?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Only the club&apos;s count goes away. Profiles, sessions and
                  slots keep {item.name}.
                </AlertDialogDescription>
                <AlertDialogFooter>
                  <AlertDialogClose render={<Button variant="outline" />}>
                    Cancel
                  </AlertDialogClose>
                  <AlertDialogClose
                    render={<Button variant="destructive" />}
                    onClick={remove}
                  >
                    Remove
                  </AlertDialogClose>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </TableCell>
    </TableRow>
  );
};
