import { cn } from "cn";
import type { ReactNode } from "react";

import { Logo } from "./logo";

interface SiteHeaderProps {
  /** Main navigation, e.g. <MainNavigation items={getAppNav(role)} />. Omit for none. */
  nav?: ReactNode;
  /** Right-hand side, e.g. <UserMenu />, <AuthButtons /> or a Dashboard button. */
  actions?: ReactNode;
  /** Hamburger menu shown instead of `nav` below `sm`, e.g. <MobileMenu />. */
  menu?: ReactNode;
  /** "inverted" = light text on the brand colour (landing hero). */
  tone?: "default" | "inverted";
  className?: string;
}

/**
 * Layout shell of the header: logo on the left, navigation, actions on the
 * right. It knows nothing about users or roles; each route-group layout
 * decides WHAT goes into `nav` and `actions`.
 */
export const SiteHeader = ({
  nav,
  actions,
  menu,
  tone = "default",
  className,
}: SiteHeaderProps) => (
  <header
    className={cn(
      "border-border bg-background text-foreground flex items-center gap-x-3 border-b-(length:--border-w) px-4 py-4 sm:gap-x-8 sm:px-6",
      // Re-maps the colour tokens, so nav links and buttons adapt on their own.
      tone === "inverted" && "surface-inverted",
      className
    )}
  >
    <Logo />

    {/* On phones the links move into the hamburger `menu`. */}
    {nav && <div className="hidden sm:block sm:flex-1">{nav}</div>}

    {(actions || menu) && (
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {actions}
        {menu && <div className="flex sm:hidden">{menu}</div>}
      </div>
    )}
  </header>
);
