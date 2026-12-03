import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MonthCalendar } from "./month-calendar";

const OCTOBER = { year: 2026, month: 10 };

describe("MonthCalendar", () => {
  it("labels the table with the month and weekdays", () => {
    render(<MonthCalendar month={OCTOBER} />);

    const table = screen.getByRole("table", { name: "October 2026" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(7);
    expect(
      within(table).getByRole("columnheader", { name: "Monday" })
    ).toBeInTheDocument();
  });

  it("renders one row per week", () => {
    render(<MonthCalendar month={OCTOBER} />);

    expect(screen.getAllByRole("row")).toHaveLength(6);
  });

  it("marks today", () => {
    const { container } = render(
      <MonthCalendar month={OCTOBER} today="2026-10-15" />
    );

    const current = container.querySelectorAll('[aria-current="date"]');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("15");
  });

  it("marks nothing when today is outside the grid", () => {
    const { container } = render(
      <MonthCalendar month={OCTOBER} today="2026-12-01" />
    );

    expect(container.querySelector('[aria-current="date"]')).toBeNull();
  });

  it("renders custom content in the matching day", () => {
    render(
      <MonthCalendar
        month={OCTOBER}
        renderDay={(day) =>
          day.date === "2026-10-28" ? <span>Britpop Night</span> : null
        }
      />
    );

    const cell = screen.getByText("Britpop Night").closest("td");
    expect(cell?.querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-10-28"
    );
  });
});
