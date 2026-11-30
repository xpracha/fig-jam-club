import { cn } from "cn";
import { Music } from "lucide-react";
import Image from "next/image";

interface SongCoverProps {
  /** Album art; without it a music-note tile is shown. */
  coverUrl?: string;
  size?: "sm" | "md";
  className?: string;
}

/** Square album-art thumbnail used in song lists. */
export const SongCover = ({
  coverUrl,
  size = "md",
  className,
}: SongCoverProps) => (
  <span
    data-size={size}
    className={cn(
      "rounded-control edge border-border bg-success text-success-foreground relative flex size-11 shrink-0 items-center justify-center overflow-hidden data-[size=sm]:size-8",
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
