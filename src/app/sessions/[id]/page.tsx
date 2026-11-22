import { notFound } from "next/navigation";

import { SessionHeader } from "@/modules/jam-sessions/components/session-header";
import { YourSlotsCard } from "@/modules/jam-sessions/components/your-slots-card";
import { MOCK_CURRENT_USER_ID } from "@/modules/jam-sessions/mock-data";
import { getJamSessionDetail } from "@/modules/jam-sessions/server";

const SessionPage = async ({ params }: PageProps<"/sessions/[id]">) => {
  const { id } = await params;
  const session = await getJamSessionDetail(Number(id));

  if (!session) {
    notFound();
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <SessionHeader session={session} />
        <YourSlotsCard
          setlist={session.setlist}
          currentUserId={MOCK_CURRENT_USER_ID}
        />
      </div>
    </main>
  );
};

export default SessionPage;
