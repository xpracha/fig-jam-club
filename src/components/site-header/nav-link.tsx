"use client";

import { cva } from "class-variance-authority";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import type { ReactNode } from "react";

import { isActivePath } from "./is-active-path";

const navLinkVariants = cva(
  "rounded-control font-heading focus-ring block px-2.5 py-1.5 text-base whitespace-nowrap",
  {
    variants: {
      active: {
        true: "text-foreground decoration-cta font-bold underline decoration-3 underline-offset-8",
        false: "text-muted-foreground hover:text-foreground font-medium",
      },
    },
    defaultVariants: {
      active: false,
    },
  }
);

interface NavLinkProps {
  href: Route;
  children: ReactNode;
}

interface NavLinkViewProps extends NavLinkProps {
  active: boolean;
}

const NavLinkView = ({ href, children, active }: NavLinkViewProps) => (
  <Link
    href={href}
    aria-current={active ? "page" : undefined}
    className={navLinkVariants({ active })}
  >
    {children}
  </Link>
);

const ActiveAwareNavLink = ({ href, children }: NavLinkProps) => {
  const pathname = usePathname();
  // One value drives both the styling and aria-current, so the link can
  // never LOOK active without screen readers also hearing "current page".
  const active = isActivePath(pathname, href);

  return (
    <NavLinkView href={href} active={active}>
      {children}
    </NavLinkView>
  );
};

export const NavLink = ({ href, children }: NavLinkProps) => (
  <Suspense
    fallback={
      <NavLinkView href={href} active={false}>
        {children}
      </NavLinkView>
    }
  >
    <ActiveAwareNavLink href={href}>{children}</ActiveAwareNavLink>
  </Suspense>
);
