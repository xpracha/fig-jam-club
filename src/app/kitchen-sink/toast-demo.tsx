"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

// The toast of every type, with the examples of #82.
const TOASTS = [
  {
    type: "error",
    show: () => toast.error("Couldn't sign you up – the slot is full"),
  },
  {
    type: "success",
    show: () => toast.success("Signed up for Drums on song 3"),
  },
  {
    type: "warning",
    show: () => toast.warning("You were moved to the substitute queue"),
  },
  { type: "info", show: () => toast.info("Sign-ups open on Monday") },
  { type: "default", show: () => toast("Wonderwall removed from the setlist") },
] as const;

/** Buttons that show a toast of each type (kitchen sink only). */
export const ToastDemo = () => (
  <>
    {TOASTS.map(({ type, show }) => (
      <Button key={type} variant="outline" size="sm" onClick={show}>
        Toast: {type}
      </Button>
    ))}
  </>
);
