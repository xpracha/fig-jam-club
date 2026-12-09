"use client";

import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useOptimistic, useTransition } from "react";

import { UrlPendingContext } from "@/lib/url-pending";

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

// AgendaTabs — switches between suggestions, songs on setlists and played
// songs (SONG-6, SONG-7). A clicked tab is marked at once, and inside a
// UrlPendingProvider the list dims, while the server renders the new tab.
export const AgendaTabs = ({ active, counts }: AgendaTabsProps) => {
  const router = useRouter();
  const shared = use(UrlPendingContext);
  const [, startOwnTransition] = useTransition();
  const startTransition = shared?.startTransition ?? startOwnTransition;
  const [shown, setShown] = useOptimistic(active);

  return (
    <nav
      aria-label="Song lists"
      className="-mx-4 flex gap-5 overflow-x-auto px-4 sm:mx-0 sm:gap-7 sm:overflow-visible sm:px-0"
    >
      {TABS.map(({ tab, label }) => {
        const href = songsTabHref(tab);
        return (
          <Link
            key={tab}
            href={href}
            aria-current={tab === shown ? "page" : undefined}
            onNavigate={(event) => {
              event.preventDefault();
              startTransition(() => {
                setShown(tab);
                router.push(href, { scroll: false });
              });
            }}
            className={cn(
              "font-heading focus-ring -mb-0.5 border-b-(length:--border-w-heavy) border-transparent pb-1.5 text-base whitespace-nowrap",
              tab === shown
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
        );
      })}
    </nav>
  );
};
