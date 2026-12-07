import { filterSlots, formatStillNeeded, hasFreePlace } from "../lib/slots";
import type { SetlistItem } from "../types";
import { SignUpNotice } from "./sign-up-notice";
import { SongCard } from "./song-card";

interface SetlistProps {
  setlist: SetlistItem[];
}

// Setlist — the session's songs with what is still needed
export const Setlist = ({ setlist }: SetlistProps) => {
  const stillNeeded = formatStillNeeded(filterSlots(setlist, hasFreePlace));
  const sorted = setlist.toSorted((a, b) => a.position - b.position);

  return (
    <section aria-labelledby="setlist-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="setlist-heading" className="type-heading-lg">
          Setlist
        </h2>

        {stillNeeded && (
          <p className="text-muted-foreground text-sm">
            Still needed: {stillNeeded}
          </p>
        )}
      </div>
      <SignUpNotice />
      {sorted.length > 0 ? (
        <ol className="flex flex-col gap-4">
          {sorted.map((item) => (
            <li key={item.id}>
              <SongCard item={item} />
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
