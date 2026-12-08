import { Badge } from "@/components/ui/badge";

import { catalogProvider } from "../catalog/provider";
import type { SongSuggestion } from "../types";

// SongStatus — "Not on <catalog>" for a song added by hand (SONG-2), else a dash
export const SongStatus = ({
  song,
}: {
  song: Pick<SongSuggestion, "fromCatalog">;
}) =>
  song.fromCatalog ? (
    <span className="text-muted-foreground">
      <span aria-hidden>—</span>
      <span className="sr-only">Suggested</span>
    </span>
  ) : (
    <Badge variant="neutral" raised>
      Not on {catalogProvider.name}
    </Badge>
  );
