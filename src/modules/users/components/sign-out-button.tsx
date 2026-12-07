"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export const SignOutButton = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const signOut = () =>
    startTransition(async () => {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error(error.message ?? "Could not log out");
        return;
      }
      // signOut() re-renders nothing by itself: leave and refetch the server components.
      router.push("/");
      router.refresh();
    });

  return (
    <Button variant="ghost" size="sm" disabled={isPending} onClick={signOut}>
      Log out
    </Button>
  );
};
