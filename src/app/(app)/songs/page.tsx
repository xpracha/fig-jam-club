import type { Metadata } from "next";
import { connection } from "next/server";

import { AgendaHeader } from "@/modules/songs/components/agenda-header";
import { AgendaTabs } from "@/modules/songs/components/agenda-tabs";
import { AgendaToolbar } from "@/modules/songs/components/agenda-toolbar";
import { PlayedTable } from "@/modules/songs/components/played-table";
import { SuggestionsTable } from "@/modules/songs/components/suggestions-table";
import { parseAgendaParams } from "@/modules/songs/schemas";
import {
  getAgendaTab,
  getCatalogueTrackIds,
  getSongGenres,
} from "@/modules/songs/server";
import type { AgendaParams } from "@/modules/songs/types";
import { canManageSongs, canVote } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "Songs · FI-g Jam Club" };

const isFiltered = (params: AgendaParams) =>
  params.q !== "" ||
  params.genre !== null ||
  params.artist !== null ||
  (params.tab === "suggestions" && params.hideOnSetlist);

// SongsPage — the club's song agenda: suggestions with votes and played songs
const SongsPage = async ({ searchParams }: PageProps<"/songs">) => {
  const params = parseAgendaParams(await searchParams);
  await connection();
  const now = new Date();
  const user = await getCurrentUser();
  const agenda = await getAgendaTab(params, user);
  const viewerCanVote = canVote(user?.role);
  const [catalogTrackIds, genres] = viewerCanVote
    ? await Promise.all([getCatalogueTrackIds(), getSongGenres()])
    : [[], []];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
      <AgendaHeader
        canSuggest={viewerCanVote}
        catalogTrackIds={catalogTrackIds}
        genres={genres}
      />
      <AgendaTabs active={params.tab} counts={agenda.counts} />

      <div className="flex flex-col gap-5">
        <AgendaToolbar
          params={params}
          genres={agenda.genres}
          artists={agenda.artists}
        />

        {agenda.tab === "suggestions" ? (
          <SuggestionsTable
            rows={agenda.rows}
            now={now}
            canVote={viewerCanVote}
            canManage={canManageSongs(user?.role)}
            filtered={isFiltered(params)}
          />
        ) : (
          <PlayedTable rows={agenda.rows} filtered={isFiltered(params)} />
        )}
      </div>
    </main>
  );
};

export default SongsPage;
