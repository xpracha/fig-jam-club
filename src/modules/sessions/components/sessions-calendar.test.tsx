import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { UrlPendingProvider, UrlPendingRegion } from "@/lib/url-pending";

import type { SessionState, SessionSummary } from "../types";
import { MonthNav } from "./month-nav";
import { SessionsCalendar } from "./sessions-calendar";

const push = vi.fn(() => Promise.withResolvers<null>().promise);
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onNavigate,
    ...props
  }: ComponentProps<"a"> & {
    onNavigate?: (event: { preventDefault: () => void }) => void;
  }) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        event.preventDefault();
        onNavigate?.({ preventDefault: vi.fn() });
      }}
    >
      {children}
    </a>
  ),
}));

const OCTOBER = { year: 2026, month: 10 };
const NOW = new Date("2026-10-20T12:00:00+02:00");

const session = (
  id: string,
  startsAt: string,
  status: SessionState = "SIGNUPS_OPEN"
): SessionSummary => ({
  id,
  title: id,
  startsAt,
  venue: "FI MUNI, Room A217",
  venueShort: "A217",
  status,
});

const grid = () => screen.getByRole("table", { name: "October 2026" });

describe("SessionsCalendar", () => {
  it("puts each session into its day and links to the detail", () => {
    render(
      <SessionsCalendar
        month={OCTOBER}
        now={NOW}
        sessions={[session("britpop-night", "2026-10-28T19:00:00+01:00")]}
      />
    );

    const link = within(grid()).getByRole("link", {
      name: "britpop-night, 19:00, FI MUNI, Room A217",
    });
    expect(link).toHaveAttribute("href", "/sessions/britpop-night");
    expect(link).toHaveTextContent("19:00 · A217");
    expect(link.closest("td")?.querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-10-28"
    );
  });

  it("groups late-evening sessions by the club's day, not UTC", () => {
    render(
      <SessionsCalendar
        month={OCTOBER}
        now={NOW}
        sessions={[session("late", "2026-10-14T22:30:00Z")]}
      />
    );

    const link = within(grid()).getByRole("link", { name: /late/u });
    expect(link.closest("td")?.querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-10-15"
    );
  });

  it("announces cancelled and draft sessions", () => {
    render(
      <SessionsCalendar
        month={OCTOBER}
        now={NOW}
        sessions={[
          session("halloween", "2026-10-28T19:00:00+01:00", "CANCELLED"),
          session("soundtracks", "2026-10-21T19:00:00+02:00", "DRAFT"),
        ]}
      />
    );

    expect(
      within(grid()).getByRole("link", {
        name: "halloween, cancelled, 19:00, FI MUNI, Room A217",
      })
    ).toBeInTheDocument();
    expect(
      within(grid()).getByRole("link", {
        name: "soundtracks, draft, 19:00, FI MUNI, Room A217",
      })
    ).toBeInTheDocument();
  });

  it("marks today", () => {
    const { container } = render(
      <SessionsCalendar month={OCTOBER} now={NOW} sessions={[]} />
    );

    expect(
      container.querySelector('table [aria-current="date"]')
    ).toHaveTextContent("20");
  });

  it("tells phone users when the month has no sessions", () => {
    render(<SessionsCalendar month={OCTOBER} now={NOW} sessions={[]} />);

    expect(screen.getByText("No sessions this month.")).toBeInTheDocument();
  });
});

describe("SessionsCalendar while loading", () => {
  it("draws the month grid without chips and marks it busy", () => {
    const { container } = render(
      <SessionsCalendar month={OCTOBER} now={NOW} />
    );

    expect(grid()).toBeInTheDocument();
    expect(within(grid()).queryAllByRole("link")).toHaveLength(0);
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(
      screen.queryByText("No sessions this month.")
    ).not.toBeInTheDocument();
  });
});

describe("MonthNav", () => {
  it("links to the neighbouring months across a year boundary", () => {
    render(<MonthNav month={{ year: 2026, month: 12 }} />);

    expect(
      screen.getByRole("heading", { name: "December 2026" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Previous month, November 2026" })
    ).toHaveAttribute("href", "/sessions?month=2026-11");
    expect(
      screen.getByRole("link", { name: "Next month, January 2027" })
    ).toHaveAttribute("href", "/sessions?month=2027-01");
  });

  it("spins the clicked chevron and dims the calendar while the month loads", async () => {
    const user = userEvent.setup();
    render(
      <UrlPendingProvider>
        <MonthNav month={OCTOBER} />
        <UrlPendingRegion>
          <SessionsCalendar month={OCTOBER} now={NOW} sessions={[]} />
        </UrlPendingRegion>
      </UrlPendingProvider>
    );
    const next = screen.getByRole("link", {
      name: "Next month, November 2026",
    });
    const previous = screen.getByRole("link", {
      name: "Previous month, September 2026",
    });
    const region = screen.getByRole("navigation", {
      name: "Month",
    }).nextElementSibling;

    expect(region).toHaveAttribute("aria-busy", "false");

    await user.click(next);

    expect(push).toHaveBeenCalledWith("/sessions?month=2026-11", {
      scroll: false,
    });
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(next.querySelector('[data-slot="spinner"]')).toBeInTheDocument();
    expect(previous.querySelector('[data-slot="spinner"]')).toBeNull();
  });
});
