"use client";

import { useState } from "react";
import { toast } from "sonner";

import { ButtonLink } from "@/components/ui/button-link";

import type { MyJam } from "../types";
import { MyJamCard } from "./my-jam-card";

interface MyJamsListProps {
  initialJams: MyJam[];
}

/**
 * The member's upcoming sessions. Leaving only updates local state for now
 * (mocked data); later it calls a server action.
 */
export const MyJamsList = ({ initialJams }: MyJamsListProps) => {
  const [jams, setJams] = useState(initialJams);

  const leave = (jamId: string, signupId: string) => {
    const signup = jams
      .find((j) => j.id === jamId)
      ?.signups.find((s) => s.id === signupId);
    if (!signup) {
      return;
    }

    setJams((current) =>
      current
        .map((j) =>
          j.id === jamId
            ? { ...j, signups: j.signups.filter((s) => s.id !== signupId) }
            : j
        )
        .filter((j) => j.signups.length > 0)
    );
    toast.success(
      signup.queuePosition === undefined
        ? `Signed out of ${signup.songTitle} (${signup.instrument})`
        : `Left the ${signup.instrument} queue for ${signup.songTitle}`
    );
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
            onLeave={(signupId) => leave(jam.id, signupId)}
          />
        </li>
      ))}
    </ul>
  );
};
