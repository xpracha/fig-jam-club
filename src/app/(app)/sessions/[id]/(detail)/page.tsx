import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageContainer } from "@/components/page-container";
import { Alert } from "@/components/ui/alert";
import { ListenerCard } from "@/modules/sessions/components/listener-card";
import { SessionHeader } from "@/modules/sessions/components/session-header";
import { Setlist } from "@/modules/sessions/components/setlist";
import { SlotSignUpProvider } from "@/modules/sessions/components/slot-sign-up-provider";
import { YourSlotsCard } from "@/modules/sessions/components/your-slots-card";
import { getSignUpAccess } from "@/modules/sessions/lib/sign-up-access";
import { getListenerPlaces, getSessionDetail } from "@/modules/sessions/server";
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
  const listeners = cancelled
    ? null
    : await getListenerPlaces(session.id, session.listenerCapacity, user.id);
  // Only its manager and admins edit it (JAM-11).
  const canEdit =
    isEditable(session.status) &&
    canManageSessions(user.role) &&
    canManageSession(user, session.managerId);

  return (
    <SlotSignUpProvider
      sessionId={session.id}
      access={getSignUpAccess(user.role, session.status)}
    >
      <PageContainer className="gap-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <SessionHeader session={session} canEdit={canEdit} />
          {listeners ? (
            <div className="flex w-full flex-col gap-4 sm:w-72">
              {/* A listener has no slots (rule 6), so only their place shows. */}
              {listeners.viewer.status === "none" ? (
                <YourSlotsCard setlist={session.setlist} />
              ) : null}
              <ListenerCard places={listeners} />
            </div>
          ) : null}
        </div>
        {/* Kept only so a saved link still finds the session; everyone was
          signed out when it was cancelled, so there is no setlist to show. */}
        {cancelled ? (
          <Alert variant="warning">
            This session was cancelled. Everyone who signed up was signed out
            and notified by email.
          </Alert>
        ) : (
          <Setlist setlist={session.setlist} />
        )}
      </PageContainer>
    </SlotSignUpProvider>
  );
};

export default SessionPage;
