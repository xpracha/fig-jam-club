import { Suspense } from "react";

import { AuthButtons } from "@/components/site-header/auth-buttons";
import { MainNavigation } from "@/components/site-header/main-navigation";
import {
  MobileMenu,
  MobileMenuGroup,
  MobileMenuLink,
} from "@/components/site-header/mobile-menu";
import { SiteHeader } from "@/components/site-header/site-header";

import { getAppNav } from "../app-nav";
import { getSignedInUser } from "../server";
import type { SignedInUser } from "../types";
import { UserMenu } from "./user-menu";

// roleOf — the role whose links the header shows; a pending account has none
const roleOf = (user: SignedInUser) =>
  user.status === "APPROVED" ? user.role : undefined;

// UserNav — role-based main navigation for the current user. Signed out, it
// has no links: every page but the landing needs an approved account (#108).
const UserNav = async () => {
  const user = await getSignedInUser();
  return user ? <MainNavigation items={getAppNav(roleOf(user))} /> : null;
};

// UserActions — right-hand header actions for the current user. On phones
// only the avatar menu stays; the rest is in the hamburger menu (UserMobileMenu).
const UserActions = async () => {
  const user = await getSignedInUser();
  if (!user) {
    return (
      <div className="hidden items-center gap-2 lg:flex">
        <AuthButtons />
      </div>
    );
  }
  return <UserMenu user={user} />;
};

// UserMobileMenu — the hamburger menu: the same links as UserNav, plus the
// actions UserActions hides on phones (Log out is in the avatar menu)
export const UserMobileMenu = async () => {
  const user = await getSignedInUser();
  if (!user) {
    return (
      <MobileMenu items={[]}>
        <MobileMenuGroup>
          <MobileMenuLink href="/login">Log in</MobileMenuLink>
          <MobileMenuLink href="/signup">Sign up</MobileMenuLink>
        </MobileMenuGroup>
      </MobileMenu>
    );
  }

  if (user.status === "PENDING") {
    return (
      <MobileMenu items={[]}>
        <MobileMenuGroup label="Waiting for approval">
          <MobileMenuLink href="/waiting">What happens next</MobileMenuLink>
        </MobileMenuGroup>
      </MobileMenu>
    );
  }

  return <MobileMenu items={getAppNav(roleOf(user))} />;
};

interface AppHeaderProps {
  /** "inverted" = light text on the brand colour (landing hero). */
  tone?: "default" | "inverted";
}

// AppHeader — the site header for every page, signed in or out
export const AppHeader = ({ tone }: AppHeaderProps) => (
  <SiteHeader
    tone={tone}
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
