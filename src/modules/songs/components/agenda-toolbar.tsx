import { songsHref } from "../routes";
import { ON_SETLIST_SORTS, PLAYED_SORTS, SUGGESTION_SORTS } from "../types";
import type {
  AgendaParams,
  OnSetlistSort,
  PlayedSort,
  SuggestionSort,
} from "../types";
import { AgendaSearch, FilterMenu } from "./agenda-controls";
import type { FilterOption } from "./agenda-controls";

const SUGGESTION_SORT_LABELS: Record<SuggestionSort, string> = {
  votes: "Most votes",
  newest: "Newest",
  title: "Title",
  artist: "Artist",
};

const ON_SETLIST_SORT_LABELS: Record<OnSetlistSort, string> = {
  date: "Soonest",
  title: "Title",
  artist: "Artist",
};

const PLAYED_SORT_LABELS: Record<PlayedSort, string> = {
  recent: "Recently played",
  title: "Title",
};

// "All" is the empty value; the URL then leaves the filter out.
const ALL = "";

const sortOptions = (params: AgendaParams): FilterOption[] => {
  switch (params.tab) {
    case "played": {
      return PLAYED_SORTS.map((sort) => ({
        value: sort,
        label: PLAYED_SORT_LABELS[sort],
        href: songsHref({ ...params, sort }),
      }));
    }
    case "on-setlist": {
      return ON_SETLIST_SORTS.map((sort) => ({
        value: sort,
        label: ON_SETLIST_SORT_LABELS[sort],
        href: songsHref({ ...params, sort }),
      }));
    }
    default: {
      return SUGGESTION_SORTS.map((sort) => ({
        value: sort,
        label: SUGGESTION_SORT_LABELS[sort],
        href: songsHref({ ...params, sort }),
      }));
    }
  }
};

const valueOptions = (
  params: AgendaParams,
  field: "genre" | "artist",
  values: string[]
): FilterOption[] => [
  { value: ALL, label: "All", href: songsHref({ ...params, [field]: null }) },
  ...values.map((value) => ({
    value,
    label: value,
    href: songsHref({ ...params, [field]: value }),
  })),
];

interface AgendaToolbarProps {
  params: AgendaParams;
  genres: string[];
  artists: string[];
}

// AgendaToolbar — search, sort and filters of the song agenda (SONG-5)
export const AgendaToolbar = ({
  params,
  genres,
  artists,
}: AgendaToolbarProps) => (
  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
    {/* Remount on tab change so the field shows the new tab's (empty) search. */}
    <AgendaSearch key={params.tab} params={params} />
    <div className="grid grid-cols-2 gap-3 *:last:odd:col-span-2 sm:flex sm:flex-wrap">
      <FilterMenu
        label="Sort"
        value={params.sort}
        options={sortOptions(params)}
      />
      <FilterMenu
        label="Genre"
        value={params.genre ?? ALL}
        options={valueOptions(params, "genre", genres)}
      />
      <FilterMenu
        label="Artist"
        value={params.artist ?? ALL}
        options={valueOptions(params, "artist", artists)}
      />
    </div>
  </div>
);
