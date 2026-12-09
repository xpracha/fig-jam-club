import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import { UrlPendingProvider, UrlPendingRegion } from "@/lib/url-pending";
import { AgendaHeader } from "@/modules/songs/components/agenda-header";
import { AgendaSkeleton } from "@/modules/songs/components/agenda-skeleton";
import { AgendaTabs } from "@/modules/songs/components/agenda-tabs";
import { AgendaToolbar } from "@/modules/songs/components/agenda-toolbar";
import { OnSetlistTable } from "@/modules/songs/components/on-setlist-table";
import { PlayedTable } from "@/modules/songs/components/played-table";
import { SuggestSongDialog } from "@/modules/songs/components/suggest-song-dialog";
import { SuggestionsTable } from "@/modules/songs/components/suggestions-table";
import { parseAgendaParams } from "@/modules/songs/schemas";
import {
  getAgendaTab,
  getAgendaTrackStates,
  getSongGenres,
} from "@/modules/songs/server";
import type { AgendaParams } from "@/modules/songs/types";
import { canManageSongs, canVote } from "@/modules/users/permissions";
import { requireCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "Songs · FI-g Jam Club" };

const isFiltered = (params: AgendaParams) =>
  params.q !== "" || params.genre !== null || params.artist !== null;

// SongsAgenda — the agenda with its data: suggestions with votes, songs on
// upcoming setlists and played songs
const SongsAgenda = async ({ params }: { params: AgendaParams }) => {
  await connection();
  const now = new Date();
  const user = await requireCurrentUser();
  const viewerCanVote = canVote(user.role);
  // The suggest dialog's data only for those who may suggest; all in parallel.
  const [agenda, trackStates, genres] = await Promise.all([
    getAgendaTab(params, user, now),
    viewerCanVote ? getAgendaTrackStates(now) : {},
    viewerCanVote ? getSongGenres() : [],
  ]);

  return (
    <PageContainer className="gap-8">
      <AgendaHeader
        action={
          viewerCanVote ? (
            <SuggestSongDialog trackStates={trackStates} genres={genres} />
          ) : null
        }
      />
      <AgendaTabs active={params.tab} counts={agenda.counts} />

      <div className="flex flex-col gap-5">
        <AgendaToolbar
          params={params}
          genres={agenda.genres}
          artists={agenda.artists}
        />

        <UrlPendingRegion>
          {agenda.tab === "suggestions" ? (
            <SuggestionsTable
              rows={agenda.rows}
              params={agenda.params}
              now={now}
              canVote={viewerCanVote}
              canManage={canManageSongs(user.role)}
              genres={genres}
              filtered={isFiltered(params)}
            />
          ) : null}
          {agenda.tab === "on-setlist" ? (
            <OnSetlistTable
              rows={agenda.rows}
              params={agenda.params}
              filtered={isFiltered(params)}
            />
          ) : null}
          {agenda.tab === "played" ? (
            <PlayedTable
              rows={agenda.rows}
              params={agenda.params}
              canSuggest={viewerCanVote}
              filtered={isFiltered(params)}
            />
          ) : null}
        </UrlPendingRegion>
      </div>
    </PageContainer>
  );
};

// SongsPage — the club's song agenda. A tab is its own Suspense boundary
// (key), so switching tabs shows the skeleton instead of the old tab; a filter
// or sort change keeps the list, dimmed by the UrlPendingProvider.
const SongsPage = async ({ searchParams }: PageProps<"/songs">) => {
  const params = parseAgendaParams(await searchParams);
  return (
    <UrlPendingProvider>
      <Suspense
        key={params.tab}
        fallback={<AgendaSkeleton active={params.tab} />}
      >
        <SongsAgenda params={params} />
      </Suspense>
    </UrlPendingProvider>
  );
};

export default SongsPage;
