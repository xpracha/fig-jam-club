import { Triangle } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";

type VoteButtonProps = Omit<
  ComponentProps<typeof Button>,
  "children" | "variant" | "size"
> & {
  count: number;
  /** Whether the viewer has already upvoted. */
  voted: boolean;
};

/**
 * Upvote toggle for the song agenda (SONG-4).
 * The "vote" button variant colours it from aria-pressed, so styling and
 * accessibility share one source of truth.
 */
export const VoteButton = ({ count, voted, ...props }: VoteButtonProps) => (
  <Button
    type="button"
    variant="vote"
    size="sm"
    aria-pressed={voted}
    aria-label={`Upvote (${count} votes)`}
    {...props}
  >
    <Triangle aria-hidden data-icon="inline-start" />
    {count}
  </Button>
);
