"use client";

import { ChevronDownIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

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

import type { SongsRoute } from "../routes";

// The agenda's state lives in the URL, so every control just navigates.
const useReplace = () => {
  const router = useRouter();
  const [, startTransition] = useTransition();
  return (href: SongsRoute) =>
    startTransition(() => router.replace(href, { scroll: false }));
};

export interface FilterOption {
  value: string;
  label: string;
  href: SongsRoute;
}

interface FilterMenuProps {
  /** "Genre", "Artist" — shown on the button and as the menu heading. */
  label: string;
  value: string;
  options: FilterOption[];
}

// FilterMenu — "Genre: Rock ▾" button with a single-choice menu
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
