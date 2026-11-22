import Link from "next/link";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { CurrentUser } from "@/modules/users/types";

interface UserMenuProps {
  // Pick = only the fields this component really uses, so callers (and the
  // kitchen sink) don't have to invent an id or role just to render it.
  user: Pick<CurrentUser, "name">;
}

/** Signed-in user: avatar + name, linking to their profile. */
export const UserMenu = ({ user }: UserMenuProps) => (
  <Link
    href="/profile"
    className="rounded-control hover:bg-muted focus-ring flex items-center gap-2.5 px-1 py-0.5"
  >
    <Avatar size="lg">
      <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
    <span className="font-heading hidden font-semibold sm:inline">
      {user.name}
    </span>
  </Link>
);
