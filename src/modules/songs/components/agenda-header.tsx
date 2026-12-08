import type { ReactNode } from "react";

interface AgendaHeaderProps {
  /** Next to the title, e.g. <SuggestSongDialog /> or its skeleton. */
  action?: ReactNode;
}

// AgendaHeader — page title, intro and an action slot ("Suggest a song")
export const AgendaHeader = ({ action }: AgendaHeaderProps) => (
  <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="flex flex-col gap-2">
      <h1 className="type-heading-xl">Song agenda</h1>
      <p className="type-body text-muted-foreground">
        Suggest songs you would like to play or hear and upvote others.
        Most-voted songs are picked for setlists first.
      </p>
    </div>
    {action}
  </div>
);
