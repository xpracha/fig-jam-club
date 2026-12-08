import { SearchBar } from "@/components/search-bar";

import { songsHref } from "../routes";
import type { AgendaParams } from "../types";
import { FilterMenu } from "./agenda-controls";
import type { FilterOption } from "./agenda-controls";

// "All" is the empty value; the URL then leaves the filter out.
const ALL = "";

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

// AgendaToolbar — search and filters of the song agenda; sorting is in the
// table's column headers (SONG-5)
export const AgendaToolbar = ({
  params,
  genres,
  artists,
}: AgendaToolbarProps) => (
  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
    {/* Remount on tab change so the field shows the new tab's (empty) search. */}
    <SearchBar
      key={params.tab}
      label="Search"
      placeholder="Search by title or artist…"
    />
    <div className="grid grid-cols-2 gap-3 *:last:odd:col-span-2 sm:flex sm:flex-wrap">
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
