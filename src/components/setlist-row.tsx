import { cn } from "cn";
import { ChevronRight, Music } from "lucide-react";
import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";

import type { Slot } from "@/components/slot/slot-state";
import { Badge } from "@/components/ui/badge";

interface SetlistRowProps {
  /** 1-based position on the setlist. */
  position: number;
  title: string;
  artist: string;
  songKey?: string;
  bpm?: number;
  coverUrl?: string;
  /** The song's instrument slots; mark the viewer with `isViewer`. */
  slots: Slot[];
  href?: Route;
  className?: string;
}

/** One song on a session's setlist (JAM-2, JAM-5, SIGN-5). */
export const SetlistRow = ({
  position,
  title,
  artist,
  songKey,
  bpm,
  coverUrl,
  slots,
  href,
  className,
}: SetlistRowProps) => {
  const filled = slots.reduce((sum, s) => sum + s.players.length, 0);
  const capacity = slots.reduce((sum, s) => sum + s.capacity, 0);
  const needs = slots
    .filter((s) => s.players.length < s.capacity)
    .map((s) => s.instrument);
  const viewerInstrument = slots.find((s) =>
    s.players.some((p) => p.isViewer)
  )?.instrument;
  const isMine = viewerInstrument !== undefined;
  const meta = [songKey && `Key ${songKey}`, bpm && `${bpm} BPM`].filter(
    (m): m is string => Boolean(m)
  );

  const content = (
    <>
      <span className="text-muted-foreground w-7 shrink-0 font-mono text-base font-semibold">
        {String(position).padStart(2, "0")}
      </span>

      <span className="rounded-control edge border-border bg-success text-success-foreground relative flex size-11 shrink-0 items-center justify-center overflow-hidden">
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt=""
            fill
            sizes="44px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <Music className="size-5" aria-hidden />
        )}
      </span>

      <span className="flex min-w-0 flex-col">
        <span className="type-heading-sm truncate">{title}</span>
        <span className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
          <span className="truncate">{artist}</span>
          {meta.map((m) => (
            <span key={m} className="shrink-0 font-mono uppercase">
              · {m}
            </span>
          ))}
        </span>
      </span>

      <span className="col-start-3 flex flex-wrap items-center gap-2 sm:col-start-4 sm:row-start-1">
        {needs.map((instrument) => (
          <Badge key={instrument} variant="punch">
            Needs: {instrument}
          </Badge>
        ))}
        {isMine ? (
          <Badge variant="default">You: {viewerInstrument}</Badge>
        ) : null}
        <span className="text-muted-foreground font-mono text-xs">
          {filled}/{capacity} filled
        </span>
        {href ? <ChevronRight className="size-4 shrink-0" aria-hidden /> : null}
      </span>
    </>
  );

  const rowClass = cn(
    "rounded-card edge grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 p-3 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto]",
    isMine ? "border-primary bg-primary-soft" : "border-border bg-card",
    href &&
      "shadow-elevation-sm tactile hover:shadow-elevation-md focus-visible:ring-ring/50 outline-none focus-visible:ring-3",
    className
  );

  return href ? (
    <Link href={href} className={rowClass}>
      {content}
    </Link>
  ) : (
    <div className={rowClass}>{content}</div>
  );
};
