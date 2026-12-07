"use client";

import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

import { useSignOut } from "../hooks/use-sign-out";

export const SignOutButton = () => {
  const { signOut, isPending } = useSignOut();

  return (
    <Button variant="ghost" size="sm" disabled={isPending} onClick={signOut}>
      Log out
    </Button>
  );
};

/** The same action as a row of a dropdown menu. */
export const SignOutMenuItem = () => {
  const { signOut, isPending } = useSignOut();

  return (
    <DropdownMenuItem disabled={isPending} onClick={signOut}>
      Log out
    </DropdownMenuItem>
  );
};
