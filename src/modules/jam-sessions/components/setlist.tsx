import { filterSlotsByState, formatStillNeeded } from "../lib/slots";
import type { SetlistItem } from "../types";
import { SongCard } from "./song-card";

interface SetlistProps {
  setlist: SetlistItem[];
  currentUserId: string | null;
}

// Setlist — the session's songs with what is still needed
export const Setlist = ({ setlist, currentUserId }: SetlistProps) => {
  const stillNeeded = formatStillNeeded(
    filterSlotsByState(setlist, "none", currentUserId)
  );
  const sorted = setlist.toSorted((a, b) => a.position - b.position);

  return (
    <section aria-labelledby="setlist-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="setlist-heading" className="font-heading text-xl font-semibold">
          Setlist
        </h2>

        {stillNeeded && (
          <p className="text-muted-foreground text-sm">
            Still needed: {stillNeeded}
          </p>
        )}
      </div>
      {sorted.length > 0 ? (
        <ol className="flex flex-col gap-4">
          {sorted.map((item) => (
            <li key={item.id}>
              <SongCard item={item} currentUserId={currentUserId} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-muted-foreground text-sm">
          The setlist hasn&apos;t been announced yet.
        </p>
      )}
    </section>
  );
};
