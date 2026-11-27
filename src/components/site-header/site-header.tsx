import { cn } from "cn";
import type { ReactNode } from "react";

import { Logo } from "./logo";

interface SiteHeaderProps {
  /** Main navigation, e.g. <MainNavigation items={PUBLIC_NAV} />. Omit for none. */
  nav?: ReactNode;
  /** Right-hand side, e.g. <UserMenu />, <AuthButtons /> or a Dashboard button. */
  actions?: ReactNode;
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
  tone = "default",
  className,
}: SiteHeaderProps) => (
  <header
    className={cn(
      "border-border bg-background text-foreground flex flex-wrap items-center gap-x-8 gap-y-3 border-b-(length:--border-w) px-4 py-4 sm:flex-nowrap sm:px-6",
      // Re-maps the colour tokens, so nav links and buttons adapt on their own.
      tone === "inverted" && "surface-inverted",
      className
    )}
  >
    <Logo />

    {nav && (
      // On phones the nav wraps to its own full-width, scrollable row.
      <div className="order-last -mx-1 w-full overflow-x-auto sm:order-none sm:mx-0 sm:w-auto sm:flex-1">
        {nav}
      </div>
    )}

    {actions && (
      <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>
    )}
  </header>
);
