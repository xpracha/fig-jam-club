import { cn } from "cn";
import type { Route } from "next";
import Link from "next/link";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button-link";
import type { Role } from "@/modules/users/types";

interface HeaderUser {
  name: string;
  role: Role;
}

interface NavItem {
  href: Route;
  label: string;
  visibleTo: (user?: HeaderUser) => boolean;
}

const isSignedIn = (u?: HeaderUser) => u !== undefined;
const isMember = (u?: HeaderUser) => u !== undefined && u.role !== "guest";
const isStaff = (u?: HeaderUser) =>
  u?.role === "manager" || u?.role === "admin";

// Single source of truth for the main navigation. The server still checks
// permissions on every page (NFR-4); hiding links is only a convenience.
const NAV_ITEMS: NavItem[] = [
  { href: "/sessions", label: "Sessions", visibleTo: () => true },
  { href: "/songs", label: "Songs", visibleTo: isSignedIn },
  { href: "/my-jams", label: "My jams", visibleTo: isMember },
  { href: "/admin", label: "Admin", visibleTo: isStaff },
];

interface SiteHeaderProps {
  /** Logged-in user; undefined = anonymous visitor. */
  user?: HeaderUser;
  /** Current pathname, used to highlight the active link. */
  currentPath: string;
  className?: string;
}

export const SiteHeader = ({
  user,
  currentPath,
  className,
}: SiteHeaderProps) => {
  const items = NAV_ITEMS.filter((item) => item.visibleTo(user));

  return (
    <header
      className={cn(
        "border-border bg-background flex flex-wrap items-center gap-x-8 gap-y-3 border-b-(length:--border-w) px-4 py-4 sm:flex-nowrap sm:px-6",
        className
      )}
    >
      <Link
        href="/"
        className="rounded-control focus-visible:ring-ring/50 flex shrink-0 items-center gap-3 outline-none focus-visible:ring-3"
      >
        <span
          aria-hidden
          className="rounded-control edge border-border bg-primary font-display text-primary-foreground shadow-elevation-sm flex size-9 items-center justify-center text-lg font-extrabold"
        >
          F
        </span>
        <span className="type-heading-md whitespace-nowrap">FI-g Jam Club</span>
      </Link>

      <nav
        aria-label="Main"
        className="order-last -mx-1 w-full overflow-x-auto sm:order-none sm:mx-0 sm:w-auto sm:flex-1"
      >
        <ul className="flex gap-1">
          {items.map((item) => {
            const active =
              currentPath === item.href ||
              currentPath.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="rounded-control font-heading text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 aria-[current=page]:text-foreground aria-[current=page]:decoration-cta block px-2.5 py-1.5 text-base font-medium whitespace-nowrap outline-none focus-visible:ring-3 aria-[current=page]:font-bold aria-[current=page]:underline aria-[current=page]:decoration-3 aria-[current=page]:underline-offset-8"
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {user ? (
          <Link
            href="/profile"
            className="rounded-control hover:bg-muted focus-visible:ring-ring/50 flex items-center gap-2.5 px-1 py-0.5 outline-none focus-visible:ring-3"
          >
            <Avatar size="lg">
              <AvatarFallback>
                {user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="font-heading hidden font-semibold sm:inline">
              {user.name}
            </span>
          </Link>
        ) : (
          <>
            <ButtonLink href="/login" variant="ghost">
              Log in
            </ButtonLink>
            <ButtonLink href="/signup" variant="cta">
              Sign up
            </ButtonLink>
          </>
        )}
      </div>
    </header>
  );
};
