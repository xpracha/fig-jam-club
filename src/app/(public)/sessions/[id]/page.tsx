import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ButtonLink } from "@/components/ui/button-link";
import { SessionHeader } from "@/modules/sessions/components/session-header";
import { Setlist } from "@/modules/sessions/components/setlist";
import { YourSlotsCard } from "@/modules/sessions/components/your-slots-card";
import { sessionEditHref } from "@/modules/sessions/routes";
import { getSessionDetail } from "@/modules/sessions/server";
import { isEditable } from "@/modules/sessions/state";
import { canManageSessions } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

export const generateMetadata = async ({
  params,
}: PageProps<"/sessions/[id]">): Promise<Metadata> => {
  const { id } = await params;
  const user = await getCurrentUser();
  const session = await getSessionDetail(id, user);
  return {
    title: session
      ? `${session.title} · FI-g Jam Club`
      : "Session not found · FI-g Jam Club",
  };
};

const SessionPage = async ({ params }: PageProps<"/sessions/[id]">) => {
  const { id } = await params;
  const user = await getCurrentUser();
  const session = await getSessionDetail(id, user);

  if (!session) {
    notFound();
  }

  const cancelled = session.status === "CANCELLED";
  const canEdit = canManageSessions(user?.role) && isEditable(session.status);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col items-start gap-4">
          <SessionHeader session={session} />
          {canEdit ? (
            <ButtonLink href={sessionEditHref(session.id)} variant="outline">
              Edit session
            </ButtonLink>
          ) : null}
        </div>
        {cancelled ? null : <YourSlotsCard setlist={session.setlist} />}
      </div>
      {/* Kept only so a saved link still finds the session; everyone was
          signed out when it was cancelled, so there is no setlist to show. */}
      {cancelled ? (
        <p className="rounded-card edge border-border bg-muted p-4">
          This session was cancelled. Everyone who signed up was signed out and
          notified by email.
        </p>
      ) : (
        <Setlist setlist={session.setlist} />
      )}
    </main>
  );
};

export default SessionPage;
