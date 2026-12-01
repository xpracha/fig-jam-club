import { cn } from "cn";
import { Music } from "lucide-react";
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

const placeholderColor = (songId: string | number) => {
  let hash = 0;
  for (const char of String(songId)) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 1_000_003;
  }
  return PLACEHOLDER_COLORS[hash % PLACEHOLDER_COLORS.length];
};

interface SongCoverProps {
  /** Album art; without it a coloured music-note tile is shown. */
  coverUrl?: string | null;
  /** Picks a stable placeholder colour when there is no cover. */
  songId?: string | number;
  size?: "sm" | "md";
  className?: string;
}

/** Square album-art thumbnail used in song lists. Decorative. */
export const SongCover = ({
  coverUrl,
  songId,
  size = "md",
  className,
}: SongCoverProps) => (
  <span
    aria-hidden
    data-size={size}
    className={cn(
      "rounded-control edge border-border bg-success text-success-foreground relative flex size-11 shrink-0 items-center justify-center overflow-hidden data-[size=sm]:size-8",
      !coverUrl && songId !== undefined && placeholderColor(songId),
      className
    )}
  >
    {coverUrl ? (
      <Image
        src={coverUrl}
        alt=""
        fill
        sizes={size === "sm" ? "32px" : "44px"}
        unoptimized
        className="object-cover"
      />
    ) : (
      <Music
        className="size-5 group-data-[size=sm]:size-4 in-data-[size=sm]:size-4"
        aria-hidden
      />
    )}
  </span>
);
