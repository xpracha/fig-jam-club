"use client";

import { ChevronDownIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { songsHref } from "../routes";
import type { SongsRoute } from "../routes";
import type { AgendaParams } from "../types";

const SEARCH_DELAY_MS = 300;

// The agenda's state lives in the URL, so every control just navigates.
const useReplace = () => {
  const router = useRouter();
  const [, startTransition] = useTransition();
  return (href: SongsRoute) =>
    startTransition(() => router.replace(href, { scroll: false }));
};

// AgendaSearch — search by title, artist or album; updates the URL while typing
export const AgendaSearch = ({ params }: { params: AgendaParams }) => {
  const replace = useReplace();
  const [query, setQuery] = useState(params.q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The timer runs after this render, so it reads the params from a ref:
  // a filter picked while typing must not be undone by the search.
  const latestParams = useRef(params);

  useEffect(() => {
    latestParams.current = params;
  });
  // Switching tabs remounts the search; a pending timer would bring the old tab back.
  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (value: string) => {
    setQuery(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const q = value.trim();
      const { current } = latestParams;
      if (q !== current.q) {
        replace(songsHref({ ...current, q }));
      }
    }, SEARCH_DELAY_MS);
  };

  return (
    <search className="w-full sm:max-w-md">
      <Field>
        <FieldLabel htmlFor="song-search">Search</FieldLabel>
        <Input
          id="song-search"
          type="search"
          placeholder="Search by title or artist…"
          value={query}
          onChange={(event) => search(event.target.value)}
        />
      </Field>
    </search>
  );
};

export interface FilterOption {
  value: string;
  label: string;
  href: SongsRoute;
}

interface FilterMenuProps {
  /** "Sort", "Genre", … — shown on the button and as the menu heading. */
  label: string;
  value: string;
  options: FilterOption[];
}

// FilterMenu — "Sort: Most votes ▾" button with a single-choice menu
export const FilterMenu = ({ label, value, options }: FilterMenuProps) => {
  const replace = useReplace();
  const selected = options.find((option) => option.value === value);

  const select = (next: unknown) => {
    const option = options.find((candidate) => candidate.value === next);
    if (option) {
      replace(option.href);
    }
  };

  const text = `${label}: ${selected?.label ?? ""}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        title={text}
        render={
          <Button
            variant="outline"
            className="w-full min-w-0 justify-between sm:w-auto sm:max-w-48"
          />
        }
      >
        <span className="flex min-w-0 gap-1">
          <span className="shrink-0">{label}:</span>
          <span className="truncate">{selected?.label}</span>
        </span>
        <ChevronDownIcon aria-hidden className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={value} onValueChange={select}>
            {options.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

interface FilterToggleProps {
  pressed: boolean;
  /** Where to go when toggled. */
  href: SongsRoute;
  children: ReactNode;
}

// FilterToggle — on/off filter button, e.g. "Hide songs on setlist"
export const FilterToggle = ({
  pressed,
  href,
  children,
}: FilterToggleProps) => {
  const replace = useReplace();
  return (
    <Button
      variant={pressed ? "default" : "outline"}
      aria-pressed={pressed}
      onClick={() => replace(href)}
      className="w-full min-w-0 sm:w-auto"
    >
      <span className="truncate">{children}</span>
    </Button>
  );
};
