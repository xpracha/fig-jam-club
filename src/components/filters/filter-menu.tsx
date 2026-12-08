"use client";

import { ChevronDownIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUrlParams } from "@/lib/use-url-params";

export interface FilterMenuOption {
  value: string;
  label: string;
}

interface FilterMenuProps {
  /** "Genre", "Status" — shown on the button and as the menu heading. */
  label: string;
  /** The search param it keeps the value in; no param means no filter. */
  param: string;
  options: FilterMenuOption[];
  /** The first option, which switches the filter off. */
  allLabel?: string;
}

/**
 * "Genre: Rock ▾" button with a single-choice menu. It applies on select,
 * is filled while a value is chosen and is switched off by "All", by picking
 * the chosen option again or by its ✕.
 */
export const FilterMenu = ({
  label,
  param,
  options,
  allLabel = "All",
}: FilterMenuProps) => {
  const { searchParams, setParams } = useUrlParams();
  const selected = options.find(
    (option) => option.value === searchParams.get(param)
  );
  const value = selected?.value ?? "";

  const apply = (next: string) =>
    setParams({ [param]: next === value ? null : next, page: null });

  const text = `${label}: ${selected?.label ?? allLabel}`;
  const variant = selected ? "default" : "outline";

  return (
    <div className="flex min-w-0 gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger
          title={text}
          render={
            <Button
              variant={variant}
              size="control"
              className="min-w-0 justify-between sm:max-w-56"
            />
          }
        >
          <span className="flex min-w-0 gap-1">
            <span className="shrink-0">{label}:</span>{" "}
            <span className="truncate">{selected?.label ?? allLabel}</span>
          </span>
          <ChevronDownIcon aria-hidden data-icon="inline-end" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{label}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={value}>
              <DropdownMenuRadioItem value="" onClick={() => apply("")}>
                {allLabel}
              </DropdownMenuRadioItem>
              <DropdownMenuSeparator />
              {options.map((option) => (
                <DropdownMenuRadioItem
                  key={option.value}
                  value={option.value}
                  onClick={() => apply(option.value)}
                >
                  {option.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {selected ? (
        <Button
          type="button"
          variant="default"
          size="icon-control"
          aria-label={`Clear the ${label} filter`}
          onClick={() => apply("")}
        >
          <XIcon aria-hidden />
        </Button>
      ) : null}
    </div>
  );
};
