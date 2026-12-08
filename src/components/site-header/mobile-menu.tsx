"use client";

import { MenuIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { isActivePath } from "./is-active-path";
import type { NavItem } from "./nav-items";

interface MobileMenuLinkProps {
  href: Route;
  children: ReactNode;
}

/** One link in the mobile menu; the current page is marked like on desktop. */
export const MobileMenuLink = ({ href, children }: MobileMenuLinkProps) => {
  // Only rendered while the menu is open, so never during prerendering.
  const pathname = usePathname();
  const active = isActivePath(pathname, href);

  return (
    <DropdownMenuLinkItem
      render={<Link href={href} />}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </DropdownMenuLinkItem>
  );
};

interface MobileMenuGroupProps {
  /** Heading of the group, e.g. the account's status; optional. */
  label?: ReactNode;
  children?: ReactNode;
}

/** A group of rows in the mobile menu; every row belongs in one. */
export const MobileMenuGroup = ({ label, children }: MobileMenuGroupProps) => (
  <DropdownMenuGroup>
    {label ? <DropdownMenuLabel>{label}</DropdownMenuLabel> : null}
    {children}
  </DropdownMenuGroup>
);

interface MobileMenuProps {
  /** The same items the desktop navigation shows. */
  items: NavItem[];
  /** Extra groups under the links, e.g. Log in and Sign up. */
  children?: ReactNode;
}

/**
 * Hamburger menu that replaces the main navigation below `sm`. Base UI's Menu
 * closes it on Esc, an outside click or a picked item, and returns focus to
 * the button.
 */
export const MobileMenu = ({ items, children }: MobileMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={<Button variant="outline" size="icon" aria-label="Open menu" />}
    >
      <MenuIcon aria-hidden />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="min-w-48">
      {items.length > 0 ? (
        <MobileMenuGroup>
          {items.map((item) => (
            <MobileMenuLink key={item.href} href={item.href}>
              {item.label}
            </MobileMenuLink>
          ))}
        </MobileMenuGroup>
      ) : null}
      {items.length > 0 && children && <DropdownMenuSeparator />}
      {children}
    </DropdownMenuContent>
  </DropdownMenu>
);
