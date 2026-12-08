"use client";

import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ManualSongForm,
  SongPickRow,
} from "@/modules/songs/components/song-picker";
import { SongPickerDialog } from "@/modules/songs/components/song-picker-dialog";

import { Row } from "./layout-helpers";

const GENRES = ["Rock", "Funk", "Soul", "Indie"];
// Select `items` let SelectValue show the label of the chosen value.
const GENRE_ITEMS = [
  { value: null, label: "No genre" },
  ...GENRES.map((genre) => ({ value: genre, label: genre })),
];

export const OverlayDemos = () => (
  <div className="flex flex-col gap-6">
    <Row label="Dialog">
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>
          Suggest a song
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Suggest a song</DialogTitle>
          <DialogDescription>
            Search Deezer or enter the song by hand.
          </DialogDescription>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>
              Cancel
            </DialogClose>
            <DialogClose render={<Button />}>Suggest</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Row>

    <Row label="Alert dialog (confirm a destructive action)">
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="destructive" />}>
          Cancel session
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>Cancel Britpop Night?</AlertDialogTitle>
          <AlertDialogDescription>
            Everyone signed up gets an email. This can&apos;t be undone.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              Keep it
            </AlertDialogClose>
            <AlertDialogClose render={<Button variant="destructive" />}>
              Cancel session
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Row>

    <Row label="Popover">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          What is a slot?
        </PopoverTrigger>
        <PopoverContent>
          <PopoverDescription>
            One instrument on one song. Sign up for a slot to play it.
          </PopoverDescription>
        </PopoverContent>
      </Popover>
    </Row>

    <Row label="Dropdown menu">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          Genre: All
          <ChevronDownIcon aria-hidden data-icon="inline-end" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Genre</DropdownMenuLabel>
            <DropdownMenuRadioGroup defaultValue="all">
              <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
              {GENRES.map((genre) => (
                <DropdownMenuRadioItem key={genre} value={genre}>
                  {genre}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuCheckboxItem defaultChecked>
              Only upcoming
            </DropdownMenuCheckboxItem>
            <DropdownMenuItem>Edit</DropdownMenuItem>
            <DropdownMenuItem disabled>Delete (disabled)</DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </Row>
  </div>
);

export const SelectDemo = () => (
  <Row label="Select">
    <Field className="w-56">
      <FieldLabel htmlFor="ks-select">Genre</FieldLabel>
      <Select items={GENRE_ITEMS} defaultValue={null}>
        <SelectTrigger id="ks-select">
          <SelectValue placeholder="No genre" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={null}>No genre</SelectItem>
            {GENRES.map((genre) => (
              <SelectItem key={genre} value={genre}>
                {genre}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
    <Field className="w-56" data-invalid>
      <FieldLabel htmlFor="ks-select-invalid">Invalid</FieldLabel>
      <Select
        items={[{ value: "guitar", label: "Guitar" }]}
        defaultValue={null}
      >
        <SelectTrigger id="ks-select-invalid" aria-invalid>
          <SelectValue placeholder="Pick an instrument" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="guitar">Guitar</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
    <Field className="w-56">
      <FieldLabel htmlFor="ks-select-disabled">Disabled</FieldLabel>
      <Select items={GENRE_ITEMS} defaultValue={null} disabled>
        <SelectTrigger id="ks-select-disabled">
          <SelectValue placeholder="No genre" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={null}>No genre</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  </Row>
);

const DEMO_SONGS = [
  { id: "superstition", title: "Superstition", artist: "Stevie Wonder" },
  { id: "le-freak", title: "Le Freak", artist: "Chic" },
  { id: "valerie", title: "Valerie", artist: "Amy Winehouse" },
];

// SongPickerDialogDemo — the dialog shell of "Suggest a song" and "Add song"
export const SongPickerDialogDemo = () => {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>(["superstition"]);
  return (
    <SongPickerDialog
      open={open}
      onOpenChange={setOpen}
      trigger={<Button variant="cta" />}
      triggerContent="Song picker dialog"
      title="Add a song"
      description="One tab per way to pick a song; the dialog stays open."
      tabs={[
        {
          value: "list",
          label: "From a list",
          content: (
            <ul className="flex flex-col">
              {DEMO_SONGS.map((song) => (
                <SongPickRow
                  key={song.id}
                  title={song.title}
                  artist={song.artist}
                  detail={song.artist}
                  picked={picked.includes(song.id)}
                  actionLabel="Add"
                  pickedLabel="Added"
                  onPick={() => setPicked([...picked, song.id])}
                />
              ))}
            </ul>
          ),
        },
        {
          value: "manual",
          label: "Add manually",
          content: <ManualSongForm submitLabel="Add" onSubmit={() => true} />,
        },
      ]}
    />
  );
};
