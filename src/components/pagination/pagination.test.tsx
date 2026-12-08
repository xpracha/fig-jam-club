import { fireEvent, render, screen } from "@testing-library/react";
import type { Route } from "next";
import { describe, expect, it, vi } from "vitest";

import { pageNumbers, paginate } from "./paginate";
import { Pagination } from "./pagination";

const hrefFor = (page: number) => `/admin/sessions?page=${page}` as Route;
const items = Array.from({ length: 23 }, (_item, index) => index + 1);

describe("paginate", () => {
  it("returns the first page", () => {
    expect(paginate(items, 1, 10)).toEqual({
      items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      page: 1,
      pageCount: 3,
    });
  });

  it("returns a middle page", () => {
    expect(paginate(items, 2, 10).items).toEqual([
      11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    ]);
  });

  it("returns the last, shorter page", () => {
    expect(paginate(items, 3, 10)).toEqual({
      items: [21, 22, 23],
      page: 3,
      pageCount: 3,
    });
  });

  it("clamps a page out of range", () => {
    expect(paginate(items, 9, 10).page).toBe(3);
    expect(paginate(items, 0, 10).page).toBe(1);
    expect(paginate(items, Number.NaN, 10).page).toBe(1);
  });

  it("has no pages for an empty list", () => {
    expect(paginate([], 4, 10)).toEqual({ items: [], page: 1, pageCount: 0 });
  });
});

describe("pageNumbers", () => {
  it("shows the first, the last and the neighbours of the current page", () => {
    expect(pageNumbers(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
  });

  it("shows a page instead of a gap of one", () => {
    expect(pageNumbers(3, 10)).toEqual([1, 2, 3, 4, null, 10]);
  });

  it("shows every page of a short list", () => {
    expect(pageNumbers(1, 3)).toEqual([1, 2, 3]);
  });
});

describe("Pagination", () => {
  it("shows nothing for a single page", () => {
    const { container } = render(
      <Pagination page={1} pageCount={1} onPageChange={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("disables Previous on the first page and Next on the last", () => {
    const { rerender } = render(
      <Pagination page={1} pageCount={3} onPageChange={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: /Previous/u })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();

    rerender(<Pagination page={3} pageCount={3} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Next/u })).toBeDisabled();
  });

  it("marks the current page and reports the page picked", () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} pageCount={3} onPageChange={onPageChange} />);

    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    fireEvent.click(screen.getByRole("button", { name: "Page 1" }));
    expect(onPageChange.mock.calls).toEqual([[3], [1]]);
  });

  it("links to the pages of a list kept in the URL", () => {
    render(<Pagination page={2} pageCount={3} hrefFor={hrefFor} />);

    expect(
      screen.getByRole("navigation", { name: "Pagination" })
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute(
      "href",
      "/admin/sessions?page=3"
    );
    expect(screen.getByRole("link", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });
});
