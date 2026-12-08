import { cn } from "cn";
import type { ComponentProps } from "react";

const WIDTHS = {
  default: "max-w-6xl",
  narrow: "max-w-4xl",
  form: "max-w-lg",
} as const;

type PageContainerProps = ComponentProps<"main"> & {
  /** narrow: single-column reading pages (My jams, My sessions); form: one form (Profile). */
  width?: keyof typeof WIDTHS;
};

/** The page's <main>: centred, one max width and the same side padding everywhere (NFR-1). */
export const PageContainer = ({
  width = "default",
  className,
  ...props
}: PageContainerProps) => (
  <main
    className={cn(
      "mx-auto flex w-full min-w-0 flex-col gap-6 px-4 py-10 sm:px-6",
      WIDTHS[width],
      className
    )}
    {...props}
  />
);
