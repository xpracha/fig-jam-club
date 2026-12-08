"use client";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

import { useSignOut } from "../hooks/use-sign-out";

/** "Log out" as a row of a dropdown menu. */
export const SignOutMenuItem = () => {
  const { signOut, isPending } = useSignOut();

  return (
    <DropdownMenuItem disabled={isPending} onClick={signOut}>
      Log out
    </DropdownMenuItem>
  );
};
