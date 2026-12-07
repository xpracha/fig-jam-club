import type { NextRequest } from "next/server";

import { musicCatalog } from "@/modules/songs/catalog/server";
import { catalogSearchSchema } from "@/modules/songs/schemas";
import { canVote } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

// GET /api/songs/search?q=… — music catalog tracks for the song pickers
// (SONG-1, JAM-2). Only the server calls the catalog (NFR-2), and only for
// members, who are the ones picking songs (NFR-4).
export const GET = async (request: NextRequest) => {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canVote(user.role)) {
    return Response.json(
      { error: "Only approved members can search songs" },
      { status: 403 }
    );
  }
  const parsed = catalogSearchSchema.safeParse({
    q: request.nextUrl.searchParams.get("q") ?? "",
  });
  if (!parsed.success) {
    return Response.json({ error: "Invalid search" }, { status: 400 });
  }

  try {
    return Response.json(await musicCatalog.search(parsed.data.q));
  } catch (error) {
    // The catalog is down or refuses requests: the picker offers the manual form.
    console.error("Music catalog search failed", error);
    return Response.json(
      { error: "The music catalog can't be searched right now" },
      { status: 502 }
    );
  }
};
