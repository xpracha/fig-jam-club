import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SearchBar } from "./search-bar";

const replace = vi.fn();
let searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/songs",
  useSearchParams: () => searchParams,
}));

const searchBar = () => <SearchBar label="Search" />;

const field = () => screen.getByRole("searchbox", { name: "Search" });
const type = (value: string) =>
  fireEvent.change(field(), { target: { value } });
const lastHref = () => replace.mock.lastCall?.[0];

/** The URL changed to these params (a navigation finished). */
const navigated = (rerender: (ui: React.ReactNode) => void, query: string) => {
  searchParams = new URLSearchParams(query);
  rerender(searchBar());
};

beforeEach(() => {
  vi.useFakeTimers();
  searchParams = new URLSearchParams();
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("SearchBar", () => {
  it("navigates once, after the user stops typing", () => {
    render(searchBar());

    type("z");
    type("zo");
    type("zom");
    act(() => vi.advanceTimersByTime(299));
    expect(replace).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(replace).toHaveBeenCalledOnce();
    expect(lastHref()).toBe("/songs?q=zom");
  });

  it("keeps the other params and goes back to the first page", () => {
    searchParams = new URLSearchParams("tab=played&sort=title&page=3");
    render(searchBar());

    type("zom");
    act(() => vi.advanceTimersByTime(300));

    expect(lastHref()).toBe("/songs?tab=played&sort=title&q=zom");
  });

  it("keeps a filter picked while the search is waiting", () => {
    const { rerender } = render(searchBar());

    type("zom");
    navigated(rerender, "genre=Rock");
    act(() => vi.advanceTimersByTime(300));

    expect(replace).toHaveBeenCalledOnce();
    expect(lastHref()).toBe("/songs?genre=Rock&q=zom");
  });

  it("does not navigate when the search ends up unchanged", () => {
    render(searchBar());

    type("zom");
    type("  ");
    act(() => vi.advanceTimersByTime(300));

    expect(replace).not.toHaveBeenCalled();
  });

  it("clears the search with one click, without waiting", () => {
    searchParams = new URLSearchParams("q=zom&genre=Rock");
    render(searchBar());

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));

    expect(lastHref()).toBe("/songs?genre=Rock");
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: "Clear search" })
    ).not.toBeInTheDocument();
  });

  it("removes the param when cleared, so the URL has no empty q", () => {
    searchParams = new URLSearchParams("q=zom");
    render(searchBar());

    type("");
    act(() => vi.advanceTimersByTime(300));

    expect(lastHref()).toBe("/songs");
  });

  it("uses its own param name", () => {
    render(<SearchBar label="Search" paramName="title" />);

    type("jam");
    act(() => vi.advanceTimersByTime(300));

    expect(lastHref()).toBe("/songs?title=jam");
  });

  it("shows a search set by another navigation, e.g. Show it on a duplicate", () => {
    const { rerender } = render(searchBar());

    navigated(rerender, "q=Holubí dům");

    expect(field()).toHaveValue("Holubí dům");
  });

  it("drops a pending search when another navigation sets the search", () => {
    const { rerender } = render(searchBar());

    type("zom");
    navigated(rerender, "q=Holubí dům");
    act(() => vi.advanceTimersByTime(300));

    expect(replace).not.toHaveBeenCalled();
    expect(field()).toHaveValue("Holubí dům");
  });

  it("keeps typing when its own earlier search reaches the URL", () => {
    const { rerender } = render(searchBar());

    type("zo");
    act(() => vi.advanceTimersByTime(300));
    type("zombie");
    navigated(rerender, "q=zo");

    expect(field()).toHaveValue("zombie");
  });

  it("shows an outside search for a text it searched before (Show it)", () => {
    const { rerender } = render(searchBar());
    const searched = (query: string) => {
      act(() => vi.advanceTimersByTime(300));
      navigated(rerender, query);
    };

    type("Zombie");
    searched("q=Zombie");
    type("");
    searched("");
    // "Show it" on a duplicate of Zombie
    navigated(rerender, "q=Zombie");

    expect(field()).toHaveValue("Zombie");
  });

  it("drops a pending search when unmounted", () => {
    const { unmount } = render(searchBar());

    type("zom");
    unmount();
    act(() => vi.advanceTimersByTime(300));

    expect(replace).not.toHaveBeenCalled();
  });
});
