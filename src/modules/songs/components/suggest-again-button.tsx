"use client";

import { RotateCcwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import { suggestAgainAction } from "../actions";

interface SuggestAgainButtonProps {
  songId: string;
  title: string;
}

// SuggestAgainButton — suggests a played song again; it starts with the
// viewer's upvote (SONG-7)
export const SuggestAgainButton = ({
  songId,
  title,
}: SuggestAgainButtonProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const suggest = () =>
    startTransition(async () => {
      const result = await suggestAgainAction({ songId });
      if (result.ok) {
        toast.success(`Suggested “${title}” again`);
        return;
      }
      if ("existingHref" in result) {
        const { existingHref } = result;
        toast.error(result.error, {
          action: {
            label: "Show it",
            onClick: () => router.push(existingHref),
          },
        });
        return;
      }
      toast.error(result.error);
    });

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={suggest}
      aria-label={`Suggest ${title} again`}
    >
      {isPending ? (
        <Spinner aria-hidden data-icon="inline-start" />
      ) : (
        <RotateCcwIcon aria-hidden data-icon="inline-start" />
      )}
      Suggest again
    </Button>
  );
};
