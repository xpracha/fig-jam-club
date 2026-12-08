"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { use, useState, useTransition } from "react";
import type { ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button-link";
import { Spinner } from "@/components/ui/spinner";
import { UrlPendingContext } from "@/lib/url-pending";

interface MonthNavLinkProps {
  href: Route;
  label: string;
  icon: ReactNode;
}

// MonthNavLink — chevron link to a neighbouring month, spinning while it loads
export const MonthNavLink = ({ href, label, icon }: MonthNavLinkProps) => {
  const router = useRouter();
  const shared = use(UrlPendingContext);
  const [ownPending, startOwnTransition] = useTransition();
  const startTransition = shared?.startTransition ?? startOwnTransition;
  const isPending = shared?.isPending ?? ownPending;
  const [clicked, setClicked] = useState(false);

  return (
    <ButtonLink
      href={href}
      variant="outline"
      size="icon"
      aria-label={label}
      onNavigate={(event) => {
        event.preventDefault();
        setClicked(true);
        startTransition(() => router.push(href, { scroll: false }));
      }}
    >
      {clicked && isPending ? <Spinner aria-hidden /> : icon}
    </ButtonLink>
  );
};
