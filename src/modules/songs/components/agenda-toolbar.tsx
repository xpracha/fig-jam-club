import { FilterBar } from "@/components/filters/filter-bar";
import { FilterMenu } from "@/components/filters/filter-menu";
import { SearchBar } from "@/components/search-bar";

import type { AgendaParams } from "../types";

const toOptions = (values: string[]) =>
  values.map((value) => ({ value, label: value }));

interface AgendaToolbarProps {
  params: AgendaParams;
  genres: string[];
  artists: string[];
}

// AgendaToolbar — search and filters of the song agenda; sorting is in the
// table's column headers (SONG-5)
export const AgendaToolbar = ({
  params,
  genres,
  artists,
}: AgendaToolbarProps) => (
  <FilterBar
    clearParams={["q", "genre", "artist"]}
    search={
      // Remount on tab change so the field shows the new tab's (empty) search.
      <SearchBar
        key={params.tab}
        label="Search"
        placeholder="Search by title or artist…"
      />
    }
  >
    <FilterMenu label="Genre" param="genre" options={toOptions(genres)} />
    <FilterMenu label="Artist" param="artist" options={toOptions(artists)} />
  </FilterBar>
);
