"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * Toasts coloured by their type, with the same tokens as <Alert> (#82):
 * error red, success green, warning amber, info brand purple. Each has a soft
 * background, a border in the strong colour and dark text (WCAG AA, NFR-10).
 * A plain `toast()` keeps the card look, with the ink border and shadow.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      richColors
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--success-bg": "var(--success-soft)",
          "--success-border": "var(--success)",
          "--success-text": "var(--success-soft-foreground)",
          "--error-bg": "var(--destructive-soft)",
          "--error-border": "var(--destructive)",
          "--error-text": "var(--destructive-soft-foreground)",
          "--warning-bg": "var(--warning-soft)",
          "--warning-border": "var(--warning)",
          "--warning-text": "var(--warning-soft-foreground)",
          "--info-bg": "var(--info-soft)",
          "--info-border": "var(--info)",
          "--info-text": "var(--info-soft-foreground)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast edge! shadow-elevation-sm!",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
