import type { CurrentUser } from "@/modules/users/types";

import { AuthButtons } from "./auth-buttons";
import { MainNavigation } from "./main-navigation";
import { getAppNav, PUBLIC_NAV } from "./nav-items";
import { SiteHeader } from "./site-header";
import { UserMenu } from "./user-menu";

interface AppHeaderProps {
  /** Signed-in user; undefined = anonymous visitor. */
  user: CurrentUser | undefined;
}

/**
 * The header most layouts use. It depends on WHO is looking, not on which
 * route group the page is in: a signed-in user keeps the same navigation on
 * public pages too (e.g. /sessions), so it never changes under them.
 */
export const AppHeader = ({ user }: AppHeaderProps) =>
  user ? (
    <SiteHeader
      nav={<MainNavigation items={getAppNav(user.role)} />}
      actions={<UserMenu user={user} />}
    />
  ) : (
    <SiteHeader
      nav={<MainNavigation items={PUBLIC_NAV} />}
      actions={<AuthButtons />}
    />
  );
