"use client";

import { cn } from "cn";
import { Minus, Plus } from "lucide-react";
import * as React from "react";

interface NumberStepperProps {
  /** Starting value when the stepper keeps its own value. */
  defaultValue?: number;
  /** The value, when a form owns it (with onValueChange). */
  value?: number;
  min?: number;
  max?: number;
  /** Submitted with a <form> under this name (hidden input). */
  name?: string;
  /** Accessible name of the group (and of the number when there is no id), e.g. "Slot capacity". */
  label: string;
  /** Id of the number input, for a <FieldLabel htmlFor>; the visible label then names it. */
  id?: string;
  disabled?: boolean;
  /** Marks the number invalid (with data-invalid on the surrounding Field). */
  "aria-invalid"?: boolean;
  onValueChange?: (value: number) => void;
  className?: string;
}

/**
 * Compact "− 1 +" control for a capacity: the buttons step by one, the
 * number can also be typed. Every value is kept between min and max.
 */
const NumberStepper = ({
  defaultValue = 0,
  value: controlled,
  min = 0,
  max = 99,
  name,
  label,
  id,
  disabled = false,
  "aria-invalid": invalid,
  onValueChange,
  className,
}: NumberStepperProps) => {
  const [own, setOwn] = React.useState(defaultValue);
  const value = controlled ?? own;
  // What is typed, while it isn't a whole number in range yet ("", "1" of "12").
  const [draft, setDraft] = React.useState<string | null>(null);

  const change = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    setOwn(clamped);
    setDraft(null);
    if (clamped !== value) {
      onValueChange?.(clamped);
    }
  };

  const type = (text: string) => {
    const typed = Number(text);
    if (
      text !== "" &&
      Number.isInteger(typed) &&
      typed >= min &&
      typed <= max
    ) {
      change(typed);
    } else {
      setDraft(text);
    }
  };

  // Leaving the field settles what was typed: empty keeps the value.
  const settle = () => {
    if (draft === null) {
      return;
    }
    const typed = Number(draft);
    if (draft === "" || !Number.isFinite(typed)) {
      setDraft(null);
    } else {
      change(Math.round(typed));
    }
  };

  const buttonClass =
    "flex size-8 shrink-0 items-center justify-center text-foreground hover:bg-muted disabled:opacity-50 disabled:hover:bg-transparent [&_svg]:size-3.5";

  return (
    <fieldset
      aria-label={label}
      data-slot="number-stepper"
      disabled={disabled}
      className={cn(
        "rounded-control edge border-border bg-card shadow-elevation-sm has-aria-invalid:border-destructive has-aria-invalid:ring-destructive/25 inline-flex h-8 items-center overflow-hidden has-aria-invalid:ring-3",
        className
      )}
    >
      <button
        type="button"
        className={buttonClass}
        onClick={() => change(value - 1)}
        disabled={value <= min}
        aria-label="Decrease"
      >
        <Minus />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        // A visible <label htmlFor={id}> names the number; without one, the label prop does.
        aria-label={id ? undefined : label}
        aria-invalid={invalid}
        min={min}
        max={max}
        step={1}
        value={draft ?? value}
        onChange={(event) => type(event.target.value)}
        onBlur={settle}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            settle();
          }
        }}
        className="type-mono w-10 [appearance:textfield] bg-transparent text-center outline-none focus-visible:underline [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        className={buttonClass}
        onClick={() => change(value + 1)}
        disabled={value >= max}
        aria-label="Increase"
      >
        <Plus />
      </button>
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </fieldset>
  );
};

export { NumberStepper };
