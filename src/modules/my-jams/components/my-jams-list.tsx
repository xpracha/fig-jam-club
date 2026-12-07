"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ButtonLink } from "@/components/ui/button-link";
import { changeSlotAction } from "@/modules/sessions/actions";

import type { MyJam, MySignup } from "../types";
import { MyJamCard } from "./my-jam-card";

interface MyJamsListProps {
  initialJams: MyJam[];
}

// withoutSignup — the jams without the sign-up, dropping a jam left empty
const withoutSignup = (jams: MyJam[], jamId: string, signupId: string) =>
  jams
    .map((j) =>
      j.id === jamId
        ? { ...j, signups: j.signups.filter((s) => s.id !== signupId) }
        : j
    )
    .filter((j) => j.signups.length > 0);

const leftMessage = (signup: MySignup) =>
  signup.status === "playing"
    ? `Signed out of ${signup.songTitle} (${signup.instrument})`
    : `Left the ${signup.instrument} queue for ${signup.songTitle}`;

/**
 * The member's upcoming sessions. Signing out or leaving a queue runs the
 * same server action as the session page (SIGN-3: the first substitute takes
 * a freed place); the row goes away once the server agrees.
 */
export const MyJamsList = ({ initialJams }: MyJamsListProps) => {
  const [jams, setJams] = useState(initialJams);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const leave = (jamId: string, signup: MySignup) => {
    setPendingId(signup.id);
    startTransition(async () => {
      const result = await changeSlotAction({
        kind: signup.status === "playing" ? "signOut" : "leaveQueue",
        sessionId: jamId,
        itemId: signup.itemId,
        instrument: signup.instrument,
      });
      setPendingId(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setJams((current) => withoutSignup(current, jamId, signup.id));
      toast.success(leftMessage(signup));
    });
  };

  if (jams.length === 0) {
    return (
      <div className="rounded-card edge border-border flex flex-col items-start gap-3 border-dashed p-6">
        <p className="text-muted-foreground">
          You are not signed up for any upcoming session.
        </p>
        <ButtonLink href="/sessions" variant="cta">
          Browse sessions
        </ButtonLink>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-5">
      {jams.map((jam) => (
        <li key={jam.id}>
          <MyJamCard
            jam={jam}
            pendingId={pendingId}
            onLeave={(signup) => leave(jam.id, signup)}
          />
        </li>
      ))}
    </ul>
  );
};
