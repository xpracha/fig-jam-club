import { Suspense } from "react";

import { AuthButtons } from "@/components/site-header/auth-buttons";
import { MainNavigation } from "@/components/site-header/main-navigation";
import { PUBLIC_NAV } from "@/components/site-header/nav-items";
import { SiteHeader } from "@/components/site-header/site-header";
import { ButtonLink } from "@/components/ui/button-link";

import { getAppNav } from "../app-nav";
import { getCurrentUser } from "../server";
import { UserMenu } from "./user-menu";

const AppNav = async () => {
  const user = await getCurrentUser();
  return user ? <MainNavigation items={getAppNav(user.role)} /> : null;
};

const CurrentUserMenu = async () => {
  const user = await getCurrentUser();
  return user ? <UserMenu user={user} /> : <AuthButtons />;
};

const PublicActions = async () => {
  const user = await getCurrentUser();
  if (!user) {
    return <AuthButtons />;
  }

  return (
    <>
      <ButtonLink href="/songs" variant="cta">
        Dashboard
      </ButtonLink>
      <UserMenu user={user} />
    </>
  );
};

interface PublicHeaderProps {
  /** "inverted" = light text on the brand colour (landing hero). */
  tone?: "default" | "inverted";
}

export const PublicHeader = ({ tone }: PublicHeaderProps) => (
  <SiteHeader
    tone={tone}
    nav={<MainNavigation items={PUBLIC_NAV} />}
    actions={
      <Suspense>
        <PublicActions />
      </Suspense>
    }
  />
);

export const AppHeader = () => (
  <SiteHeader
    nav={
      <Suspense>
        <AppNav />
      </Suspense>
    }
    actions={
      <Suspense>
        <CurrentUserMenu />
      </Suspense>
    }
  />
);
