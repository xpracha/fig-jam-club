import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SessionHeader } from "@/modules/sessions/components/session-header";
import { Setlist } from "@/modules/sessions/components/setlist";
import { YourSlotsCard } from "@/modules/sessions/components/your-slots-card";
import { getSessionDetail } from "@/modules/sessions/server";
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

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <SessionHeader session={session} />
        <YourSlotsCard setlist={session.setlist} />
      </div>
      <Setlist setlist={session.setlist} />
    </main>
  );
};

export default SessionPage;
