import { cn } from "cn";
import type { ComponentProps } from "react";

// Skeleton — placeholder block shown while content loads
const Skeleton = ({
  className,
  shape = "default",
  ...props
}: ComponentProps<"span"> & {
  /** "circle" = round placeholder, e.g. for an avatar. */
  shape?: "default" | "circle";
}) => (
  <span
    data-slot="skeleton"
    data-shape={shape}
    aria-hidden
    className={cn(
      "rounded-control bg-muted block animate-pulse data-[shape=circle]:rounded-full",
      className
    )}
    {...props}
  />
);

// SkeletonText — one line of placeholder text sized by the surrounding font
const SkeletonText = ({ className, ...props }: ComponentProps<"span">) => (
  <Skeleton
    className={cn(
      "block h-lh w-full bg-clip-content py-[calc((1lh-1em)/2)]",
      className
    )}
    {...props}
  />
);

export { Skeleton, SkeletonText };
