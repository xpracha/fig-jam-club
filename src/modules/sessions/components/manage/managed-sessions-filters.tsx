import { FilterBar } from "@/components/filters/filter-bar";
import { FilterMenu } from "@/components/filters/filter-menu";
import { FilterToggle } from "@/components/filters/filter-toggle";
import { SearchBar } from "@/components/search-bar";

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "SIGNUPS_OPEN", label: "Sign-ups open" },
  { value: "SIGNUPS_CLOSED", label: "Sign-ups closed" },
  { value: "FINISHED", label: "Finished" },
  { value: "CANCELLED", label: "Cancelled" },
];

const TIME_OPTIONS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
];

/**
 * Search and filters of the sessions management page. They live in the URL,
 * so they survive a reload and can be shared (#55), and apply at once (#86).
 */
export const ManagedSessionsFilterBar = () => (
  <FilterBar
    clearParams={["q", "status", "time", "manager"]}
    search={
      <SearchBar
        label="Search"
        placeholder="Search by title"
        className="lg:max-w-xs"
      />
    }
  >
    <FilterMenu label="Status" param="status" options={STATUS_OPTIONS} />
    <FilterMenu
      label="Time"
      param="time"
      options={TIME_OPTIONS}
      allLabel="Any"
    />
    <FilterToggle label="Only mine" param="manager" value="mine" />
  </FilterBar>
);
