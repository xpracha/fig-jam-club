"use client";

import { Button } from "@/components/ui/button";
import { useUrlParams } from "@/lib/use-url-params";

interface FilterToggleProps {
  label: string;
  /** The search param it sets while on; off removes it. */
  param: string;
  /** The param's value while on. */
  value?: string;
}

/** "Only mine" button: filled and pressed while the filter is on. */
export const FilterToggle = ({
  label,
  param,
  value = "1",
}: FilterToggleProps) => {
  const { searchParams, setParams } = useUrlParams();
  const on = searchParams.get(param) === value;

  return (
    <Button
      type="button"
      variant={on ? "default" : "outline"}
      aria-pressed={on}
      onClick={() => setParams({ [param]: on ? null : value, page: null })}
      className="h-11"
    >
      {label}
    </Button>
  );
};
