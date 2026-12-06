import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

import { MANAGE_SESSIONS_HREF } from "../../routes";
import type { ManagedSessionsFilters } from "../../schemas";

const STATUS_OPTIONS = [
  ["all", "All statuses"],
  ["DRAFT", "Draft"],
  ["SIGNUPS_OPEN", "Sign-ups open"],
  ["SIGNUPS_CLOSED", "Sign-ups closed"],
  ["FINISHED", "Finished"],
  ["CANCELLED", "Cancelled"],
] as const;

const TIME_OPTIONS = [
  ["all", "Upcoming and past"],
  ["upcoming", "Upcoming"],
  ["past", "Past"],
] as const;

const MANAGER_OPTIONS = [
  ["all", "Any manager"],
  ["mine", "Mine"],
] as const;

/**
 * Filters of the sessions management page: a plain GET form, so the filters
 * live in the URL, survive a reload and can be shared (#55).
 */
export const ManagedSessionsFilterForm = ({
  filters,
}: {
  filters: ManagedSessionsFilters;
}) => (
  <form
    method="get"
    action={MANAGE_SESSIONS_HREF}
    aria-label="Filter sessions"
    className="flex flex-wrap items-end gap-3"
  >
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="filter-q">Title</Label>
      <Input
        id="filter-q"
        name="q"
        type="search"
        defaultValue={filters.q}
        placeholder="Search by title"
        className="w-56"
      />
    </div>
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="filter-status">Status</Label>
      <NativeSelect
        id="filter-status"
        name="status"
        defaultValue={filters.status}
      >
        {STATUS_OPTIONS.map(([value, label]) => (
          <NativeSelectOption key={value} value={value}>
            {label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="filter-time">Time</Label>
      <NativeSelect id="filter-time" name="time" defaultValue={filters.time}>
        {TIME_OPTIONS.map(([value, label]) => (
          <NativeSelectOption key={value} value={value}>
            {label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="filter-manager">Manager</Label>
      <NativeSelect
        id="filter-manager"
        name="manager"
        defaultValue={filters.manager}
      >
        {MANAGER_OPTIONS.map(([value, label]) => (
          <NativeSelectOption key={value} value={value}>
            {label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
    {/* New filters keep the chosen sort. */}
    {filters.sort ? (
      <>
        <input type="hidden" name="sort" value={filters.sort} />
        <input type="hidden" name="dir" value={filters.dir} />
      </>
    ) : null}
    <Button type="submit" variant="outline">
      Apply filters
    </Button>
    <Link
      href={MANAGE_SESSIONS_HREF}
      className="text-muted-foreground hover:text-foreground focus-ring rounded-control px-2 py-1.5 text-sm underline underline-offset-4"
    >
      Clear
    </Link>
  </form>
);
