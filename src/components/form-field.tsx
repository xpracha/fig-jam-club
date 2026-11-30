import { cn } from "cn";
import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

interface FormFieldProps {
  /** Id of the control inside; links the label, hint and error to it. */
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  /** The control. Give it `id` and `aria-describedby={describedBy(id, …)}`. */
  children: ReactNode;
}

/** ids for `aria-describedby` of a control inside <FormField>. */
export const describedBy = (id: string, { hint = false, error = false }) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
  undefined;

/** Label + control + hint / validation error, stacked. */
export const FormField = ({
  id,
  label,
  hint,
  error,
  className,
  children,
}: FormFieldProps) => (
  <div className={cn("flex flex-col gap-1.5", className)}>
    <Label htmlFor={id} variant="field">
      {label}
    </Label>
    {children}
    {hint ? (
      <p id={`${id}-hint`} className="text-muted-foreground text-xs">
        {hint}
      </p>
    ) : null}
    {error ? (
      <p id={`${id}-error`} className="text-destructive text-xs font-semibold">
        {error}
      </p>
    ) : null}
  </div>
);
