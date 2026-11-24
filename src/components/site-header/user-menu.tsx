import Link from "next/link";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { CurrentUser } from "@/modules/users/types";

interface UserMenuProps {
  user: Pick<CurrentUser, "name">;
}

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
