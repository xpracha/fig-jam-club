"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

// useSignOut — signs the user out and takes them to the home page
export const useSignOut = () => {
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

  return { signOut, isPending };
};
