import { cn } from "cn";
import Image from "next/image";

// Placeholder colours for songs without a cover; picked by id so a song
// keeps its colour on every page.
const PLACEHOLDER_COLORS = [
  "bg-cta",
  "bg-success",
  "bg-punch",
  "bg-primary",
  "bg-chart-5",
  "bg-destructive",
];

interface SongCoverProps {
  songId: number;
  coverUrl?: string | null;
  className?: string;
}

/** Album cover of a song, or a coloured square when there is none. Decorative. */
export const SongCover = ({ songId, coverUrl, className }: SongCoverProps) => (
  <span
    aria-hidden
    className={cn(
      "rounded-control relative block size-11 shrink-0 overflow-hidden",
      !coverUrl && PLACEHOLDER_COLORS[songId % PLACEHOLDER_COLORS.length],
      className
    )}
  >
    {coverUrl ? (
      <Image
        src={coverUrl}
        alt=""
        fill
        sizes="44px"
        unoptimized
        className="object-cover"
      />
    ) : null}
  </span>
);
