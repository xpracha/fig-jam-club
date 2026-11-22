"use client";

import { cn } from "cn";
import { Minus, Plus } from "lucide-react";
import * as React from "react";

interface NumberStepperProps {
  defaultValue?: number;
  min?: number;
  max?: number;
  /** Submitted with a <form> under this name (hidden input). */
  name?: string;
  /** Accessible name, e.g. "Slot capacity". */
  label: string;
  onValueChange?: (value: number) => void;
  className?: string;
}

/** Compact "− 1 +" control, e.g. for slot capacity. */
const NumberStepper = ({
  defaultValue = 0,
  min = 0,
  max = 99,
  name,
  label,
  onValueChange,
  className,
}: NumberStepperProps) => {
  const [value, setValue] = React.useState(defaultValue);

  const change = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    setValue(clamped);
    onValueChange?.(clamped);
  };

  const buttonClass =
    "flex size-8 items-center justify-center text-foreground hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent [&_svg]:size-3.5";

  return (
    <fieldset
      aria-label={label}
      data-slot="number-stepper"
      className={cn(
        "rounded-control edge border-border bg-card shadow-elevation-sm inline-flex h-8 items-center overflow-hidden",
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
      <output aria-live="polite" className="type-mono min-w-7 text-center">
        {value}
      </output>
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
