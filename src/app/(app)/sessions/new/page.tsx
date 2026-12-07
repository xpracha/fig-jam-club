import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { listInstruments } from "@/modules/instruments/server";
import { SessionEditor } from "@/modules/sessions/components/session-editor/session-editor";
import { SessionEditorSkeleton } from "@/modules/sessions/components/session-editor/session-editor-skeleton";
import { getSongAgenda } from "@/modules/sessions/server";
import type { EditableSession } from "@/modules/sessions/types";
import { getSongGenres } from "@/modules/songs/server";
import { canManageSessions } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "New session · FI-g Jam Club" };

const NewSessionContent = async () => {
  // Without this the build would prerender it and read the database.
  await connection();
  const user = await getCurrentUser();
  // Hide the page from everyone else instead of revealing that it exists.
  if (!user || !canManageSessions(user.role)) {
    notFound();
  }

  const [instruments, agenda, genres] = await Promise.all([
    listInstruments(),
    getSongAgenda(),
    getSongGenres(),
  ]);
  // Every active instrument is offered by default (JAM-3).
  const session: EditableSession = {
    id: null,
    state: "DRAFT",
    title: "",
    theme: "",
    description: "",
    startsAt: "",
    venue: "FI MUNI, Room A217",
    listenerCapacity: 40,
    instrumentIds: instruments.filter((i) => i.active).map((i) => i.id),
    setlist: [],
  };

  return (
    <SessionEditor
      session={session}
      instruments={instruments}
      agenda={agenda}
      genres={genres}
    />
  );
};

// Create a jam session (JAM-1): the session editor without a saved session.
export default function NewSessionPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<SessionEditorSkeleton />}>
        <NewSessionContent />
      </Suspense>
    </main>
  );
}
