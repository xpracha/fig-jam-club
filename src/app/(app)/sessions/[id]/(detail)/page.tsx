import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageContainer } from "@/components/page-container";
import { SessionHeader } from "@/modules/sessions/components/session-header";
import { Setlist } from "@/modules/sessions/components/setlist";
import { SlotSignUpProvider } from "@/modules/sessions/components/slot-sign-up-provider";
import { YourSlotsCard } from "@/modules/sessions/components/your-slots-card";
import { getSignUpAccess } from "@/modules/sessions/lib/sign-up-access";
import {
  getSessionDetail,
  getSessionManagerId,
} from "@/modules/sessions/server";
import { isEditable } from "@/modules/sessions/state";
import {
  canManageSession,
  canManageSessions,
} from "@/modules/users/permissions";
import { requireCurrentUser } from "@/modules/users/server";

export const generateMetadata = async ({
  params,
}: PageProps<"/sessions/[id]">): Promise<Metadata> => {
  const { id } = await params;
  const user = await requireCurrentUser();
  const session = await getSessionDetail(id, user);
  return {
    title: session
      ? `${session.title} · FI-g Jam Club`
      : "Session not found · FI-g Jam Club",
  };
};

const SessionPage = async ({ params }: PageProps<"/sessions/[id]">) => {
  const { id } = await params;
  const user = await requireCurrentUser();
  const session = await getSessionDetail(id, user);

  if (!session) {
    notFound();
  }

  const cancelled = session.status === "CANCELLED";
  // Only its manager and admins edit it (JAM-11); members skip the lookup.
  const canEdit =
    isEditable(session.status) &&
    canManageSessions(user.role) &&
    canManageSession(user, (await getSessionManagerId(id)) ?? null);

  return (
    <SlotSignUpProvider
      sessionId={session.id}
      access={getSignUpAccess(user.role, session.status)}
    >
      <PageContainer className="gap-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <SessionHeader session={session} canEdit={canEdit} />
          {cancelled ? null : <YourSlotsCard setlist={session.setlist} />}
        </div>
        {/* Kept only so a saved link still finds the session; everyone was
          signed out when it was cancelled, so there is no setlist to show. */}
        {cancelled ? (
          <p className="rounded-card edge border-border bg-muted p-4">
            This session was cancelled. Everyone who signed up was signed out
            and notified by email.
          </p>
        ) : (
          <Setlist setlist={session.setlist} />
        )}
      </PageContainer>
    </SlotSignUpProvider>
  );
};

export default SessionPage;
