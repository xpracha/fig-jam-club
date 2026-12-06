import { Suspense } from "react";

import { AuthButtons } from "@/components/site-header/auth-buttons";
import { MainNavigation } from "@/components/site-header/main-navigation";
import type { NavItem } from "@/components/site-header/nav-items";
import { PUBLIC_NAV } from "@/components/site-header/nav-items";
import { SiteHeader } from "@/components/site-header/site-header";
import { ButtonLink } from "@/components/ui/button-link";

import { getAppNav } from "../app-nav";
import { getCurrentUser } from "../server";
import { SignOutButton } from "./sign-out-button";
import { UserMenu } from "./user-menu";

interface UserNavProps {
  signedOutItems?: NavItem[];
}

// UserNav — role-based main navigation for the current user
const UserNav = async ({ signedOutItems }: UserNavProps) => {
  const user = await getCurrentUser();
  if (user) {
    return <MainNavigation items={getAppNav(user.role)} />;
  }
  return signedOutItems ? <MainNavigation items={signedOutItems} /> : null;
};

interface UserActionsProps {
  showDashboard?: boolean;
}

// UserActions — right-hand header actions for the current user
const UserActions = async ({ showDashboard = false }: UserActionsProps) => {
  const user = await getCurrentUser();
  if (!user) {
    return <AuthButtons />;
  }

  return (
    <>
      {showDashboard && (
        <ButtonLink href="/songs" variant="cta">
          Dashboard
        </ButtonLink>
      )}
      <UserMenu user={user} />
      <SignOutButton />
    </>
  );
};

interface PublicHeaderProps {
  /** "inverted" = light text on the brand colour (landing hero). */
  tone?: "default" | "inverted";
  showDashboard?: boolean;
}

export const PublicHeader = ({ tone, showDashboard }: PublicHeaderProps) => (
  <SiteHeader
    tone={tone}
    nav={
      <Suspense fallback={<MainNavigation items={PUBLIC_NAV} />}>
        <UserNav signedOutItems={PUBLIC_NAV} />
      </Suspense>
    }
    actions={
      <Suspense>
        <UserActions showDashboard={showDashboard} />
      </Suspense>
    }
  />
);

export const AppHeader = () => (
  <SiteHeader
    nav={
      <Suspense>
        <UserNav />
      </Suspense>
    }
    actions={
      <Suspense>
        <UserActions />
      </Suspense>
    }
  />
);
