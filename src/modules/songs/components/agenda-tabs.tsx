import { cn } from "cn";
import Link from "next/link";

import { songsTabHref } from "../routes";
import type { AgendaTab, SongAgendaCounts } from "../types";

const TABS: { tab: AgendaTab; label: string }[] = [
  { tab: "suggestions", label: "Suggestions" },
  { tab: "on-setlist", label: "On setlist" },
  { tab: "played", label: "Played" },
];

interface AgendaTabsProps {
  active: AgendaTab;
  /** Omit while loading. */
  counts?: SongAgendaCounts;
}

// AgendaTabs — switches between suggestions, songs on setlists and played songs (SONG-6, SONG-7)
export const AgendaTabs = ({ active, counts }: AgendaTabsProps) => (
  <nav
    aria-label="Song lists"
    className="-mx-4 flex gap-5 overflow-x-auto px-4 sm:mx-0 sm:gap-7 sm:overflow-visible sm:px-0"
  >
    {TABS.map(({ tab, label }) => (
      <Link
        key={tab}
        href={songsTabHref(tab)}
        aria-current={tab === active ? "page" : undefined}
        className={cn(
          "font-heading focus-ring -mb-0.5 border-b-(length:--border-w-heavy) border-transparent pb-1.5 text-base whitespace-nowrap",
          tab === active
            ? "border-cta font-bold"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        {label}
        {counts ? (
          <span className="text-muted-foreground ml-1.5 font-normal">
            {counts[tab]}
          </span>
        ) : null}
      </Link>
    ))}
  </nav>
);
