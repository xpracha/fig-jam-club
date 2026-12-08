import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FilterBar } from "./filter-bar";
import { FilterMenu } from "./filter-menu";
import { FilterToggle } from "./filter-toggle";

const replace = vi.fn();
let searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/admin/sessions",
  useSearchParams: () => searchParams,
}));

const at = (query: string) => {
  searchParams = new URLSearchParams(query);
};
const lastHref = () => replace.mock.lastCall?.[0];

const STATUS = [
  { value: "DRAFT", label: "Draft" },
  { value: "FINISHED", label: "Finished" },
];
const statusMenu = () => (
  <FilterMenu label="Status" param="status" options={STATUS} />
);
const bar = () => (
  <FilterBar clearParams={["q", "status"]}>{statusMenu()}</FilterBar>
);
const pick = async (name: string) => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^Status:/u }));
  await user.click(await screen.findByRole("menuitemradio", { name }));
};

afterEach(() => {
  vi.clearAllMocks();
  at("");
});

describe("FilterMenu", () => {
  it("applies on select, keeps search and sort and goes to page 1", async () => {
    at("q=jam&sort=date&page=3");
    render(statusMenu());

    await pick("Draft");

    expect(lastHref()).toBe("/admin/sessions?q=jam&sort=date&status=DRAFT");
  });

  it("is an outline button showing All while off", () => {
    render(statusMenu());

    expect(screen.getByRole("button", { name: /^Status:/u })).toHaveTextContent(
      "Status: All"
    );
    expect(
      screen.queryByRole("button", { name: "Clear the Status filter" })
    ).not.toBeInTheDocument();
  });

  it("shows the chosen value and a ✕ that clears it", () => {
    at("status=DRAFT&q=jam");
    render(statusMenu());

    expect(screen.getByRole("button", { name: /^Status:/u })).toHaveTextContent(
      "Status: Draft"
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Clear the Status filter" })
    );

    expect(lastHref()).toBe("/admin/sessions?q=jam");
  });

  it("clears with All", async () => {
    at("status=DRAFT");
    render(statusMenu());

    await pick("All");

    expect(lastHref()).toBe("/admin/sessions");
  });

  it("clears when the chosen option is picked again", async () => {
    at("status=DRAFT");
    render(statusMenu());

    await pick("Draft");

    expect(lastHref()).toBe("/admin/sessions");
  });
});

describe("FilterToggle", () => {
  it("switches on, pressed", () => {
    render(<FilterToggle label="Only mine" param="manager" value="mine" />);
    const toggle = screen.getByRole("button", { name: "Only mine" });

    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);

    expect(lastHref()).toBe("/admin/sessions?manager=mine");
  });

  it("switches off when pressed again", () => {
    at("manager=mine&page=2");
    render(<FilterToggle label="Only mine" param="manager" value="mine" />);
    const toggle = screen.getByRole("button", { name: "Only mine" });

    expect(toggle).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(toggle);

    expect(lastHref()).toBe("/admin/sessions");
  });
});

describe("FilterBar", () => {
  it("has no Clear filters while nothing is filtered", () => {
    at("sort=date");
    render(bar());

    expect(
      screen.queryByRole("button", { name: "Clear filters" })
    ).not.toBeInTheDocument();
  });

  it("clears the filters and the search, but keeps the sort", () => {
    at("status=DRAFT&q=jam&sort=date&page=2");
    render(bar());

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(lastHref()).toBe("/admin/sessions?sort=date");
  });
});
