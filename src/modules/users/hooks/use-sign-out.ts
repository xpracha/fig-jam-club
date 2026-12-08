"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { signOutAction } from "../actions";

// useSignOut — signs the user out and takes them to the home page
export const useSignOut = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const signOut = () =>
    startTransition(async () => {
      const result = await signOutAction();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      // The action only clears the cookie: leave and refetch the server components.
      router.push("/");
      router.refresh();
    });

  return { signOut, isPending };
};
