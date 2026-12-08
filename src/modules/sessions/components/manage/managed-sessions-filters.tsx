import Link from "next/link";

import { SearchBar } from "@/components/search-bar";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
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
 * Search and filters of the sessions management page. Both live in the URL,
 * so they survive a reload and can be shared (#55). The search updates while
 * typing (#84); the filters are a plain GET form.
 */
export const ManagedSessionsFilterForm = ({
  filters,
}: {
  filters: ManagedSessionsFilters;
}) => (
  <div className="flex flex-wrap items-end gap-3">
    <SearchBar
      label="Search"
      placeholder="Search by title"
      className="sm:w-64"
    />
    <form
      method="get"
      action={MANAGE_SESSIONS_HREF}
      aria-label="Filter sessions"
      className="flex flex-wrap items-end gap-3"
    >
      <Field className="w-auto">
        <FieldLabel htmlFor="filter-status">Status</FieldLabel>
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
      </Field>
      <Field className="w-auto">
        <FieldLabel htmlFor="filter-time">Time</FieldLabel>
        <NativeSelect id="filter-time" name="time" defaultValue={filters.time}>
          {TIME_OPTIONS.map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field className="w-auto">
        <FieldLabel htmlFor="filter-manager">Manager</FieldLabel>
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
      </Field>
      {/* New filters keep the search and the chosen sort. */}
      {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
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
  </div>
);
