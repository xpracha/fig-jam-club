"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useUrlParams } from "@/lib/use-url-params";

interface ClearFiltersProps {
  /** The search params of the filters (and the search) it clears. */
  params: string[];
}

/** Shown while a filter or the search is on; switches them all off. */
export const ClearFilters = ({ params }: ClearFiltersProps) => {
  const { searchParams, setParams } = useUrlParams();
  if (!params.some((param) => searchParams.has(param))) {
    return null;
  }
  const cleared = Object.fromEntries(params.map((param) => [param, null]));

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={() => setParams({ ...cleared, page: null })}
      className="h-11"
    >
      Clear filters
    </Button>
  );
};

interface FilterBarProps {
  /** The SearchBar, on the left. */
  search?: ReactNode;
  /** FilterMenu and FilterToggle buttons. */
  children: ReactNode;
  /** Params "Clear filters" resets: every filter's, and "q" with a search. */
  clearParams: string[];
}

/** Search on the left, filters next to it; the filters wrap on phones. */
export const FilterBar = ({
  search,
  children,
  clearParams,
}: FilterBarProps) => (
  <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
    {search}
    <div className="flex min-w-0 flex-wrap items-center gap-3">
      {children}
      <ClearFilters params={clearParams} />
    </div>
  </div>
);
