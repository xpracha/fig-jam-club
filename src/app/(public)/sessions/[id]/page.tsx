import { notFound } from "next/navigation";

import { SessionHeader } from "@/modules/sessions/components/session-header";
import { Setlist } from "@/modules/sessions/components/setlist";
import { YourSlotsCard } from "@/modules/sessions/components/your-slots-card";
import { MOCK_CURRENT_USER_ID } from "@/modules/sessions/mock";
import { getSessionDetail } from "@/modules/sessions/server";

const SessionPage = async ({ params }: PageProps<"/sessions/[id]">) => {
  const { id } = await params;
  const session = await getSessionDetail(id);

  if (!session) {
    notFound();
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <SessionHeader session={session} />
        <YourSlotsCard
          setlist={session.setlist}
          currentUserId={MOCK_CURRENT_USER_ID}
        />
      </div>
      <Setlist setlist={session.setlist} currentUserId={MOCK_CURRENT_USER_ID} />
    </main>
  );
};

export default SessionPage;
