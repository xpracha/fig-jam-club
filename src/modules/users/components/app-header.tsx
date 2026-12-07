import { Suspense } from "react";

import { AuthButtons } from "@/components/site-header/auth-buttons";
import { MainNavigation } from "@/components/site-header/main-navigation";
import {
  MobileMenu,
  MobileMenuLink,
} from "@/components/site-header/mobile-menu";
import type { NavItem } from "@/components/site-header/nav-items";
import { PUBLIC_NAV } from "@/components/site-header/nav-items";
import { SiteHeader } from "@/components/site-header/site-header";
import { ButtonLink } from "@/components/ui/button-link";

import { getAppNav } from "../app-nav";
import { getCurrentUser } from "../server";
import { SignOutButton, SignOutMenuItem } from "./sign-out-button";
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

// UserActions — right-hand header actions for the current user. On phones
// only the avatar stays; the rest is in the hamburger menu (UserMobileMenu).
const UserActions = async ({ showDashboard = false }: UserActionsProps) => {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="hidden items-center gap-2 sm:flex">
        <AuthButtons />
      </div>
    );
  }

  return (
    <>
      {showDashboard && (
        <ButtonLink href="/songs" variant="cta" className="hidden sm:flex">
          Dashboard
        </ButtonLink>
      )}
      <UserMenu user={user} />
      <div className="hidden sm:flex">
        <SignOutButton />
      </div>
    </>
  );
};

// UserMobileMenu — the hamburger menu: the same links as UserNav, plus the
// actions UserActions hides on phones
const UserMobileMenu = async ({
  signedOutItems,
  showDashboard = false,
}: UserNavProps & UserActionsProps) => {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <MobileMenu items={signedOutItems ?? []}>
        <MobileMenuLink href="/login">Log in</MobileMenuLink>
        <MobileMenuLink href="/signup">Sign up</MobileMenuLink>
      </MobileMenu>
    );
  }

  return (
    <MobileMenu items={getAppNav(user.role)}>
      {showDashboard && (
        <MobileMenuLink href="/songs">Dashboard</MobileMenuLink>
      )}
      <SignOutMenuItem />
    </MobileMenu>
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
    menu={
      <Suspense>
        <UserMobileMenu
          signedOutItems={PUBLIC_NAV}
          showDashboard={showDashboard}
        />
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
    menu={
      <Suspense>
        <UserMobileMenu />
      </Suspense>
    }
  />
);
