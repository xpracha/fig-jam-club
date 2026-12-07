import type { Metadata } from "next";

import { MyJamsList } from "@/modules/my-jams/components/my-jams-list";
import { MOCK_MY_JAMS } from "@/modules/my-jams/mock";

// Cancelled sessions drop out: everyone was signed out of them.
const myJams = MOCK_MY_JAMS.filter((jam) => jam.status !== "CANCELLED");

export const metadata: Metadata = { title: "My jams · FI-g Jam Club" };

// Member's own upcoming sessions (Figma: 05 My jams). Data is mocked for now.
export default function MyJamsPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2">
        <h1 className="type-heading-xl">My jams</h1>
        <p className="text-muted-foreground max-w-xl text-sm">
          Upcoming sessions you are signed up to play in, including substitute
          queues. You can sign out of a slot or leave a queue any time.
        </p>
      </div>

      <MyJamsList initialJams={myJams} />
    </main>
  );
}
