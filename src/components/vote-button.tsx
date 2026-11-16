import { cn } from "cn";
import { Triangle } from "lucide-react";
import type { ComponentProps } from "react";

import { buttonVariants } from "@/components/ui/button";

type VoteButtonProps = Omit<ComponentProps<"button">, "children"> & {
  count: number;
  /** Whether the viewer has already upvoted. */
  voted: boolean;
};

/**
 * Upvote toggle for the song agenda (SONG-4).
 * Built on the outline button; the "voted" look comes from aria-pressed,
 * so styling and accessibility share one source of truth.
 */
export const VoteButton = ({
  count,
  voted,
  className,
  ...props
}: VoteButtonProps) => (
  <button
    type="button"
    aria-pressed={voted}
    aria-label={
      voted ? `Remove vote (${count} votes)` : `Upvote (${count} votes)`
    }
    className={cn(
      buttonVariants({ variant: "outline", size: "sm" }),
      "aria-pressed:bg-punch aria-pressed:text-punch-foreground aria-pressed:hover:bg-punch/90 min-w-14 gap-1 px-2.5 font-mono",
      className
    )}
    {...props}
  >
    <Triangle className="size-2.5! fill-current" aria-hidden />
    {count}
  </button>
);
