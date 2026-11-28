import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

// AgendaHeader — page title, intro and the "Suggest a song" action
export const AgendaHeader = ({ canSuggest }: { canSuggest: boolean }) => (
  <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="flex flex-col gap-2">
      <h1 className="type-display max-sm:text-3xl">Song agenda</h1>
      <p className="type-body text-muted-foreground">
        Suggest songs you would like to play or hear and upvote others.
        Most-voted songs are picked for setlists first.
      </p>
    </div>
    {canSuggest ? (
      // Not implemented yet: Deezer search and manual entry dialog (SONG-1 … SONG-3).
      <Button variant="cta" className="self-start sm:self-auto" disabled>
        <PlusIcon aria-hidden />
        Suggest a song
      </Button>
    ) : null}
  </div>
);
