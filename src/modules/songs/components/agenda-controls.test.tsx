import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { parseAgendaParams } from "../schemas";
import { AgendaSearch } from "./agenda-controls";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const params = parseAgendaParams({});

const type = (value: string) =>
  fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), {
    target: { value },
  });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("AgendaSearch", () => {
  it("navigates once, after the user stops typing", () => {
    render(<AgendaSearch params={params} />);

    type("z");
    type("zo");
    type("zom");
    act(() => vi.advanceTimersByTime(299));
    expect(replace).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(replace).toHaveBeenCalledOnce();
    expect(replace.mock.calls[0]?.[0]).toContain("q=zom");
  });

  it("keeps a filter picked while the search is waiting", () => {
    const { rerender } = render(<AgendaSearch params={params} />);

    type("zom");
    rerender(<AgendaSearch params={{ ...params, genre: "Rock" }} />);
    act(() => vi.advanceTimersByTime(300));

    expect(replace).toHaveBeenCalledOnce();
    expect(replace.mock.calls[0]?.[0]).toContain("genre=Rock");
  });

  it("does not navigate when the search ends up unchanged", () => {
    render(<AgendaSearch params={params} />);

    type("zom");
    type("  ");
    act(() => vi.advanceTimersByTime(300));

    expect(replace).not.toHaveBeenCalled();
  });

  it("shows a search set by another navigation, e.g. Show it on a duplicate", () => {
    const { rerender } = render(<AgendaSearch params={params} />);

    rerender(<AgendaSearch params={{ ...params, q: "Holubí dům" }} />);

    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue(
      "Holubí dům"
    );
  });

  it("drops a pending search when another navigation sets the search", () => {
    const { rerender } = render(<AgendaSearch params={params} />);

    type("zom");
    rerender(<AgendaSearch params={{ ...params, q: "Holubí dům" }} />);
    act(() => vi.advanceTimersByTime(300));

    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue(
      "Holubí dům"
    );
  });

  it("keeps typing when its own earlier search reaches the URL", () => {
    const { rerender } = render(<AgendaSearch params={params} />);

    type("zo");
    act(() => vi.advanceTimersByTime(300));
    type("zombie");
    rerender(<AgendaSearch params={{ ...params, q: "zo" }} />);

    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue(
      "zombie"
    );
  });

  it("shows an outside search for a text it searched before (Show it)", () => {
    const { rerender } = render(<AgendaSearch params={params} />);
    const searched = (q: string) => {
      act(() => vi.advanceTimersByTime(300));
      rerender(<AgendaSearch params={{ ...params, q }} />);
    };

    type("Zombie");
    searched("Zombie");
    type("");
    searched("");
    // "Show it" on a duplicate of Zombie
    rerender(<AgendaSearch params={{ ...params, q: "Zombie" }} />);

    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue(
      "Zombie"
    );
  });

  it("drops a pending search when unmounted", () => {
    const { unmount } = render(<AgendaSearch params={params} />);

    type("zom");
    unmount();
    act(() => vi.advanceTimersByTime(300));

    expect(replace).not.toHaveBeenCalled();
  });
});
