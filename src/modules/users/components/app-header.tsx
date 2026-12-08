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
import { getSignedInUser } from "../server";
import type { SignedInUser } from "../types";
import { UserMenu } from "./user-menu";

// roleOf — the role whose links the header shows; a pending account has none
const roleOf = (user: SignedInUser) =>
  user.status === "APPROVED" ? user.role : undefined;

interface UserNavProps {
  signedOutItems?: NavItem[];
}

// UserNav — role-based main navigation for the current user
const UserNav = async ({ signedOutItems }: UserNavProps) => {
  const user = await getSignedInUser();
  if (user) {
    return <MainNavigation items={getAppNav(roleOf(user))} />;
  }
  return signedOutItems ? <MainNavigation items={signedOutItems} /> : null;
};

interface UserActionsProps {
  showDashboard?: boolean;
}

// UserActions — right-hand header actions for the current user. On phones
// only the avatar menu stays; the rest is in the hamburger menu (UserMobileMenu).
const UserActions = async ({ showDashboard = false }: UserActionsProps) => {
  const user = await getSignedInUser();
  if (!user) {
    return (
      <div className="hidden items-center gap-2 sm:flex">
        <AuthButtons />
      </div>
    );
  }

  return (
    <>
      {showDashboard && user.status === "APPROVED" && (
        <ButtonLink href="/songs" variant="cta" className="hidden sm:flex">
          Dashboard
        </ButtonLink>
      )}
      <UserMenu user={user} />
    </>
  );
};

// UserMobileMenu — the hamburger menu: the same links as UserNav, plus the
// actions UserActions hides on phones (Log out is in the avatar menu)
const UserMobileMenu = async ({
  signedOutItems,
  showDashboard = false,
}: UserNavProps & UserActionsProps) => {
  const user = await getSignedInUser();
  if (!user) {
    return (
      <MobileMenu items={signedOutItems ?? []}>
        <MobileMenuLink href="/login">Log in</MobileMenuLink>
        <MobileMenuLink href="/signup">Sign up</MobileMenuLink>
      </MobileMenu>
    );
  }

  return (
    <MobileMenu items={getAppNav(roleOf(user))}>
      {showDashboard && user.status === "APPROVED" && (
        <MobileMenuLink href="/songs">Dashboard</MobileMenuLink>
      )}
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
