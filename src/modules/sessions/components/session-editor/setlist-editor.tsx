"use client";

import { cn } from "cn";
import { ArrowDown, ArrowUp, GripVertical, X } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { SongCover } from "@/components/song-cover";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { FieldError } from "@/components/ui/field";
import { catalogProvider } from "@/modules/songs/catalog/provider";

import type {
  SessionFormInput,
  SetlistItemInput,
  SetlistSlotInput,
} from "../../schemas";
import type { InstrumentCategory } from "../../types";
import { AddSlotsToAllDialog } from "./add-slots-to-all-dialog";
import { EditSongDialog } from "./edit-song-dialog";
import { SongSlots } from "./song-slots";

interface SetlistEditorProps {
  /** `useFieldArray` fields: items plus a stable `id` for keys. */
  items: (SetlistItemInput & { id: string })[];
  /** All club instruments, for the songs' slots. */
  instruments: InstrumentCategory[];
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  onAddSlotsToAll: (slots: SetlistSlotInput[]) => void;
  /** The Add song button, in the card's header. */
  addSong?: ReactNode;
  disabled?: boolean;
  error?: string;
}

const songMeta = (item: SetlistItemInput) =>
  [
    item.artist,
    item.genre,
    item.songKey && `Key ${item.songKey}`,
    item.bpm && `${item.bpm} BPM`,
  ]
    .filter(Boolean)
    .join(" · ");

/** Setlist being built: reorder, remove and set each song's slots (JAM-2, JAM-3, JAM-4). */
export const SetlistEditor = ({
  items,
  instruments,
  onMove,
  onRemove,
  onAddSlotsToAll,
  addSong,
  disabled = false,
  error,
}: SetlistEditorProps) => {
  const { control } = useFormContext<SessionFormInput>();
  // `items` keep the values of the last add, move or remove; key and tempo
  // change later (Edit song).
  const values = useWatch({ control, name: "setlist" });
  // Index of the row being dragged (mouse); keyboard users use the arrows.
  const [dragIndex, setDragIndex] = useState<number>();
  const count = items.length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <CardTitle>
            <h2>
              Setlist · {count} {count === 1 ? "song" : "songs"}
            </h2>
          </CardTitle>
          {disabled ? null : (
            <div className="flex flex-wrap items-center gap-2">
              <AddSlotsToAllDialog
                instruments={instruments.filter((i) => i.active)}
                onAdd={onAddSlotsToAll}
                disabled={count === 0}
              />
              {addSong}
            </div>
          )}
        </div>
        <CardDescription>Drag or use the arrows to reorder</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          {count === 0 ? (
            <Empty>
              <EmptyDescription>
                No songs yet. Use Add song to pick from the agenda,{" "}
                {catalogProvider.name} or add one manually.
              </EmptyDescription>
            </Empty>
          ) : (
            <ol aria-label="Setlist" className="flex flex-col gap-2">
              {items.map((item, index) => (
                // Mouse-only drag & drop; the arrow buttons are the keyboard way.
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
                <li
                  key={item.id}
                  draggable={!disabled}
                  onDragStart={() => setDragIndex(index)}
                  onDragEnd={() => setDragIndex(undefined)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== undefined && dragIndex !== index) {
                      onMove(dragIndex, index);
                    }
                    setDragIndex(undefined);
                  }}
                  className={cn(
                    "rounded-card edge border-border bg-card shadow-elevation-sm flex flex-col gap-2 p-2.5",
                    dragIndex === index && "opacity-50"
                  )}
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <GripVertical
                      className={cn(
                        "text-muted-foreground size-4 shrink-0",
                        disabled ? "hidden" : "cursor-grab"
                      )}
                      aria-hidden
                    />
                    <span className="text-muted-foreground w-5 shrink-0 font-mono text-sm font-semibold">
                      {index + 1}
                    </span>
                    <SongCover
                      songId={item.source === "song" ? item.songId : undefined}
                      coverUrl={item.coverUrl}
                    />
                    <span className="flex min-w-0 flex-1 basis-32 flex-col">
                      <span className="type-heading-sm truncate">
                        {item.title}
                      </span>
                      <span className="text-muted-foreground truncate font-mono text-xs">
                        {songMeta(values[index] ?? item)}
                      </span>
                    </span>
                    <span className="ml-auto flex shrink-0 items-center">
                      <EditSongDialog
                        index={index}
                        songTitle={item.title}
                        disabled={disabled}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={disabled || index === 0}
                        onClick={() => onMove(index, index - 1)}
                        aria-label={`Move ${item.title} up`}
                      >
                        <ArrowUp aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={disabled || index === count - 1}
                        onClick={() => onMove(index, index + 1)}
                        aria-label={`Move ${item.title} down`}
                      >
                        <ArrowDown aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={disabled}
                        onClick={() => onRemove(index)}
                        aria-label={`Remove ${item.title}`}
                      >
                        <X aria-hidden />
                      </Button>
                    </span>
                  </div>
                  <div className="sm:pl-8">
                    <SongSlots
                      index={index}
                      songTitle={item.title}
                      instruments={instruments}
                      disabled={disabled}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
          {/* Announced to screen readers when it appears. */}
          <FieldError>{error}</FieldError>
        </div>
      </CardContent>
    </Card>
  );
};
