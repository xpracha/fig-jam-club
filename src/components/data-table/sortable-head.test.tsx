import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Table, TableHeader, TableRow } from "@/components/ui/table";

import type { SortDir } from "./sort";
import { SortableHead } from "./sortable-head";

let searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/admin/sessions",
  useSearchParams: () => searchParams,
}));

const head = (sort: string | null, dir: SortDir, firstDir: SortDir = "asc") => (
  <Table>
    <TableHeader>
      <TableRow>
        <SortableHead column="votes" sort={sort} dir={dir} firstDir={firstDir}>
          Votes
        </SortableHead>
      </TableRow>
    </TableHeader>
  </Table>
);

const link = () => screen.getByRole("link", { name: /Votes/u });

afterEach(() => {
  searchParams = new URLSearchParams();
});

describe("SortableHead", () => {
  it("sorts by the column in its first direction, back on page 1", () => {
    searchParams = new URLSearchParams("q=jam&status=DRAFT&page=3");
    render(head(null, "asc", "desc"));

    expect(link()).toHaveAttribute(
      "href",
      "/admin/sessions?q=jam&status=DRAFT&sort=votes&dir=desc"
    );
    expect(screen.getByRole("columnheader")).not.toHaveAttribute("aria-sort");
  });

  it("reverses the order of the column it is sorted by", () => {
    searchParams = new URLSearchParams("sort=votes&dir=asc");
    render(head("votes", "asc"));

    expect(link()).toHaveAttribute(
      "href",
      "/admin/sessions?sort=votes&dir=desc"
    );
  });

  it("tells assistive tech the direction it is sorted in", () => {
    render(head("votes", "desc"));

    expect(screen.getByRole("columnheader")).toHaveAttribute(
      "aria-sort",
      "descending"
    );
    expect(link()).toHaveAccessibleName("Votes, sorted descending");
  });

  it("is not active when the table is sorted by another column", () => {
    render(head("title", "asc"));

    expect(screen.getByRole("columnheader")).not.toHaveAttribute("aria-sort");
    expect(link()).toHaveAccessibleName("Votes");
  });
});
