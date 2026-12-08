"use client";

import Link from "next/link";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { CurrentUser } from "../types";
import { SignOutMenuItem } from "./sign-out-menu-item";

interface UserMenuProps {
  user: Pick<CurrentUser, "name">;
}

/**
 * The signed-in user's avatar (+ name from `sm` up), opening a menu with
 * Profile and Log out. Base UI's Menu handles the keyboard, Esc and outside clicks.
 */
export const UserMenu = ({ user }: UserMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        // A plain button: the avatar is the trigger's look, not a Button variant.
        <button
          type="button"
          aria-label={`Account menu for ${user.name}`}
          className="rounded-control hover:bg-muted focus-ring data-popup-open:bg-muted flex cursor-pointer items-center gap-2.5 px-1 py-0.5"
        />
      }
    >
      <Avatar size="lg">
        <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="font-heading hidden font-semibold sm:inline">
        {user.name}
      </span>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="min-w-40">
      <DropdownMenuLinkItem render={<Link href="/profile" />}>
        Profile
      </DropdownMenuLinkItem>
      <SignOutMenuItem />
    </DropdownMenuContent>
  </DropdownMenu>
);
