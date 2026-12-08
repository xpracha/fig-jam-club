"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { ButtonLink } from "@/components/ui/button-link";
import { Empty, EmptyContent, EmptyDescription } from "@/components/ui/empty";
import {
  changeListenerAction,
  changeSlotAction,
} from "@/modules/sessions/actions";

import type { MyJam, MySignup } from "../types";
import { MyJamCard } from "./my-jam-card";

interface MyJamsListProps {
  jams: MyJam[];
}

/** A place the member gives up: a sign-up, or without one the listener place. */
interface LeftPlace {
  jamId: string;
  signupId?: string;
}

// withoutPlace — the jams without the place, dropping a jam left empty
const withoutPlace = (jams: MyJam[], { jamId, signupId }: LeftPlace) =>
  jams
    .map((j) => {
      if (j.id !== jamId) {
        return j;
      }
      return signupId === undefined
        ? { ...j, listener: undefined }
        : { ...j, signups: j.signups.filter((s) => s.id !== signupId) };
    })
    .filter((j) => j.signups.length > 0 || j.listener !== undefined);

const leftMessage = (signup: MySignup) =>
  signup.status === "playing"
    ? `Signed out of ${signup.songTitle} (${signup.instrument})`
    : `Left the ${signup.instrument} queue for ${signup.songTitle}`;

const leftListenersMessage = (jam: MyJam) =>
  jam.listener?.status === "waitlisted"
    ? `Left the listener waitlist for ${jam.title}`
    : `You're no longer coming to ${jam.title}`;

/**
 * The member's upcoming sessions. Signing out, leaving a queue or giving up a
 * listener place runs the same server actions as the session page (SIGN-3,
 * LIST-3: the first one waiting takes a freed place). The row goes away at
 * once; the server's fresh list replaces it when the action revalidates
 * /my-jams, or brings it back if it refuses.
 */
export const MyJamsList = ({ jams: serverJams }: MyJamsListProps) => {
  // Several changes may be in flight; each one hides its own row.
  const [jams, hidePlace] = useOptimistic(serverJams, withoutPlace);
  const [, startTransition] = useTransition();

  const leaveListeners = (jam: MyJam) =>
    startTransition(async () => {
      hidePlace({ jamId: jam.id });
      const result = await changeListenerAction({
        kind: "leave",
        sessionId: jam.id,
      });
      if (result.ok) {
        toast.success(leftListenersMessage(jam));
      } else {
        toast.error(result.error);
      }
    });

  const leave = (jamId: string, signup: MySignup) =>
    startTransition(async () => {
      hidePlace({ jamId, signupId: signup.id });
      const result = await changeSlotAction({
        kind: signup.status === "playing" ? "signOut" : "leaveQueue",
        sessionId: jamId,
        itemId: signup.itemId,
        instrument: signup.instrument,
      });
      if (result.ok) {
        toast.success(leftMessage(signup));
      } else {
        toast.error(result.error);
      }
    });

  if (jams.length === 0) {
    return (
      <Empty>
        <EmptyDescription>
          You are not signed up for any upcoming session.
        </EmptyDescription>
        <EmptyContent>
          <ButtonLink href="/sessions" variant="cta">
            Browse sessions
          </ButtonLink>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <ul className="flex flex-col gap-5">
      {jams.map((jam) => (
        <li key={jam.id}>
          <MyJamCard
            jam={jam}
            onLeave={(signup) => leave(jam.id, signup)}
            onLeaveListeners={() => leaveListeners(jam)}
          />
        </li>
      ))}
    </ul>
  );
};
