import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import { listCategories } from "@/modules/instruments/server";
import { SessionEditor } from "@/modules/sessions/components/session-editor/session-editor";
import { SessionEditorSkeleton } from "@/modules/sessions/components/session-editor/session-editor-skeleton";
import { getEditableSession } from "@/modules/sessions/server";
import { getSongAgenda, getSongGenres } from "@/modules/songs/server";
import { canManageSessions } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

type EditSessionPageProps = PageProps<"/sessions/[id]/edit">;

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
    listCategories(),
    getSongAgenda(),
    getSongGenres(),
  ]);
  if (!session) {
    notFound();
  }

  // Not stored until #92: a session without slots yet offers every active
  // instrument, as a new one does (JAM-3).
  const offered =
    session.instrumentIds.length > 0
      ? session
      : {
          ...session,
          instrumentIds: instruments.filter((i) => i.active).map((i) => i.id),
        };

  return (
    <SessionEditor
      session={offered}
      instruments={instruments}
      agenda={agenda}
      genres={genres}
    />
  );
};

// Create / edit a jam session (Figma: 04 Session editor). Data is mocked for now.
export default function EditSessionPage(props: EditSessionPageProps) {
  return (
    <PageContainer>
      <Suspense fallback={<SessionEditorSkeleton />}>
        <EditSessionContent {...props} />
      </Suspense>
    </PageContainer>
  );
}
