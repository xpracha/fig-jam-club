import { cn } from "cn";
import type { ComponentProps } from "react";

// Skeleton — placeholder block shown while content loads
const Skeleton = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    data-slot="skeleton"
    aria-hidden
    className={cn("rounded-control bg-muted block animate-pulse", className)}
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
