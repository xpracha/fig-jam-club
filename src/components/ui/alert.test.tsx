import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Alert } from "./alert";

describe("Alert (#82)", () => {
  it("announces an error at once, in the error colours", () => {
    render(<Alert variant="error">The slot is full</Alert>);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("The slot is full");
    expect(alert).toHaveClass("bg-destructive-soft", "border-destructive");
  });

  it.each([
    ["success", "bg-success-soft"],
    ["warning", "bg-warning-soft"],
    ["info", "bg-info-soft"],
  ] as const)("shows %s politely, in its colours", (variant, background) => {
    render(<Alert variant={variant}>Saved</Alert>);

    expect(screen.getByRole("status")).toHaveClass(background);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("is info by default", () => {
    render(<Alert>Sign-ups open on Monday</Alert>);

    expect(screen.getByRole("status")).toHaveAttribute("data-variant", "info");
  });
});
