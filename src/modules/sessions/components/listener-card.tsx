"use client";

import { HeadphonesIcon, LogOutIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { changeListenerAction } from "../actions";
import { isListenerFull } from "../lib/listeners";
import type { ListenerChange, ListenerPlaces } from "../lib/listeners";
import { useSlotSignUp } from "./slot-sign-up-provider";

interface ListenerCardProps {
  places: ListenerPlaces;
}

// describeSpot — the viewer's listener place in words
const describeSpot = ({ viewer, viewerPerforms }: ListenerPlaces) => {
  if (viewer.status === "attending") {
    return "You're coming as a listener.";
  }
  if (viewer.status === "waitlisted") {
    return `You're #${viewer.position} on the listener waitlist.`;
  }
  return viewerPerforms
    ? "You're playing, so you're already in."
    : "Not playing? Come and listen.";
};

// ListenerCard — the session's listener places and the viewer's RSVP (LIST-1 … LIST-3)
export const ListenerCard = ({ places }: ListenerCardProps) => {
  const { sessionId, access } = useSlotSignUp();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { viewer, viewerPerforms, capacity, attending, waitlisted } = places;
  const registered = viewer.status !== "none";
  const full = isListenerFull(places);

  const run = (kind: ListenerChange) =>
    startTransition(async () => {
      const result = await changeListenerAction({ kind, sessionId });
      if (!result.ok) {
        toast.error(result.error);
      }
    });

  const canJoin = access === "allowed" && !viewerPerforms && capacity > 0;

  return (
    <Card size="sm" className="w-full sm:w-72">
      <CardHeader>
        <CardTitle>Listeners</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">{describeSpot(places)}</p>
          {registered && access === "allowed" ? (
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => setConfirmOpen(true)}
            >
              <LogOutIcon data-icon="inline-start" aria-hidden />
              {viewer.status === "waitlisted" ? "Leave waitlist" : "Not coming"}
            </Button>
          ) : null}
          {!registered && canJoin ? (
            <Button size="sm" disabled={pending} onClick={() => run("join")}>
              <HeadphonesIcon data-icon="inline-start" aria-hidden />
              {full ? "Join listener waitlist" : "Attend as listener"}
            </Button>
          ) : null}
          <p className="text-muted-foreground text-xs">
            {capacity === 0
              ? "This session takes no listeners"
              : `${attending} of ${capacity} listener places taken${
                  waitlisted > 0 ? `, ${waitlisted} waiting` : ""
                }`}
          </p>
        </div>
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {viewer.status === "waitlisted"
                ? `You will leave the listener waitlist and lose your position #${viewer.position}.`
                : "You will give up your listener place. Someone else may take it."}
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="outline" />}>
                Cancel
              </AlertDialogClose>
              <AlertDialogClose
                render={<Button variant="destructive" />}
                onClick={() => run("leave")}
              >
                {viewer.status === "waitlisted"
                  ? "Leave waitlist"
                  : "Not coming"}
              </AlertDialogClose>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
};
