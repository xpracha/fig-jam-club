"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { ButtonLink } from "@/components/ui/button-link";
import { Empty, EmptyContent, EmptyDescription } from "@/components/ui/empty";
import { changeSlotAction } from "@/modules/sessions/actions";

import type { MyJam, MySignup } from "../types";
import { MyJamCard } from "./my-jam-card";

interface MyJamsListProps {
  jams: MyJam[];
}

interface LeftSignup {
  jamId: string;
  signupId: string;
}

// withoutSignup — the jams without the sign-up, dropping a jam left empty
const withoutSignup = (jams: MyJam[], { jamId, signupId }: LeftSignup) =>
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
 * a freed place). The row goes away at once; the server's fresh list replaces
 * it when the action revalidates /my-jams, or brings it back if it refuses.
 */
export const MyJamsList = ({ jams: serverJams }: MyJamsListProps) => {
  // Several sign-outs may be in flight; each one hides its own row.
  const [jams, hideSignup] = useOptimistic(serverJams, withoutSignup);
  const [, startTransition] = useTransition();

  const leave = (jamId: string, signup: MySignup) =>
    startTransition(async () => {
      hideSignup({ jamId, signupId: signup.id });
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
          <MyJamCard jam={jam} onLeave={(signup) => leave(jam.id, signup)} />
        </li>
      ))}
    </ul>
  );
};
