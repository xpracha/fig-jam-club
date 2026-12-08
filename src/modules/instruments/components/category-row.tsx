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

import { setCategoryActiveAction } from "../actions";
import type { InstrumentCategoryWithUsage } from "../types";
import { RenameCategoryForm } from "./rename-category-form";

const removalWarning = ({ name, playerCount }: InstrumentCategoryWithUsage) => {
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

export const CategoryRow = ({
  category,
}: {
  category: InstrumentCategoryWithUsage;
}) => {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const close = () => setEditing(false);

  const setActive = (active: boolean) =>
    startTransition(async () => {
      const result = await setCategoryActiveAction({
        id: category.id,
        active,
      });
      if (result.ok) {
        toast.success(`${category.name} ${active ? "restored" : "removed"}`);
      } else {
        toast.error(result.error);
      }
    });

  return (
    <TableRow data-state={category.active ? undefined : "inactive"}>
      <TableHead scope="row">
        {editing ? (
          <RenameCategoryForm category={category} onClose={close} />
        ) : (
          <span className="flex items-center gap-2">
            {category.name}
            {!category.active && <Badge variant="neutral">Removed</Badge>}
          </span>
        )}
      </TableHead>
      <TableCell>
        {category.playerCount}{" "}
        {category.playerCount === 1 ? "profile" : "profiles"} ·{" "}
        {category.slotCount} {category.active ? "" : "past "}
        {category.slotCount === 1 ? "slot" : "slots"}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-2">
          {!editing && category.active && (
            <>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Rename ${category.name}`}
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
                      aria-label={`Remove ${category.name}`}
                    />
                  }
                >
                  Remove
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogTitle>Remove {category.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {removalWarning(category)}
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
          {!category.active && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isPending}
              aria-label={`Restore ${category.name}`}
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
