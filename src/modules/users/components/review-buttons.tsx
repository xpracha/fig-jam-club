"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { reviewUserAction } from "../actions";
import type { ReviewUserInput } from "../schemas";

interface ReviewButtonsProps {
  userId: string;
  name: string;
}

export const ReviewButtons = ({ userId, name }: ReviewButtonsProps) => {
  const [isPending, startTransition] = useTransition();

  const review = (decision: ReviewUserInput["decision"]) =>
    startTransition(async () => {
      const result = await reviewUserAction({ userId, decision });
      if (result.ok) {
        toast.success(
          decision === "approve"
            ? `${name} approved`
            : `${name} rejected, account deleted`
        );
      } else {
        toast.error(result.error);
      }
    });

  return (
    <div className="flex justify-end gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={isPending}
        aria-label={`Reject ${name}`}
        onClick={() => review("reject")}
      >
        Reject
      </Button>
      <Button
        size="sm"
        disabled={isPending}
        aria-label={`Approve ${name}`}
        onClick={() => review("approve")}
      >
        Approve
      </Button>
    </div>
  );
};
