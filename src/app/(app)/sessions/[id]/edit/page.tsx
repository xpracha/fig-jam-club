import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { listInstruments } from "@/modules/instruments/server";
import { SessionEditor } from "@/modules/sessions/components/session-editor/session-editor";
import { SessionEditorSkeleton } from "@/modules/sessions/components/session-editor/session-editor-skeleton";
import {
  getEditableSession,
  getEditableSessionIds,
  getSongAgenda,
} from "@/modules/sessions/server";
import { getSongGenres } from "@/modules/songs/server";
import { canManageSessions } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

type EditSessionPageProps = PageProps<"/sessions/[id]/edit">;

export const generateStaticParams = async () => {
  const ids = await getEditableSessionIds();
  return ids.map((id) => ({ id }));
};

// Static on purpose: metadata is resolved before the role check below, so a
// session title here would leak a draft to anyone who guesses its id.
export const metadata: Metadata = { title: "Edit session · FI-g Jam Club" };

// Rendered per request (manager-only, and the form generates random ids),
// so it streams in behind the skeleton.
const EditSessionContent = async ({ params }: EditSessionPageProps) => {
  const { id } = await params;
  // Without this the build would prerender it and read the database.
  await connection();
  const user = await getCurrentUser();
  // Hide the page from everyone else instead of revealing that it exists.
  if (!user || !canManageSessions(user.role)) {
    notFound();
  }

  const [session, instruments, agenda, genres] = await Promise.all([
    getEditableSession(id),
    listInstruments(),
    getSongAgenda(),
    getSongGenres(),
  ]);
  if (!session) {
    notFound();
  }

  return (
    <SessionEditor
      session={session}
      instruments={instruments}
      agenda={agenda}
      genres={genres}
    />
  );
};

// Create / edit a jam session (Figma: 04 Session editor). Data is mocked for now.
export default function EditSessionPage(props: EditSessionPageProps) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<SessionEditorSkeleton />}>
        <EditSessionContent {...props} />
      </Suspense>
    </main>
  );
}
