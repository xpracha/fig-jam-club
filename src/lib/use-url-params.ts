"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { use, useEffect, useRef, useTransition } from "react";

import { UrlPendingContext } from "./url-pending";

/** New values of search params; null, undefined and "" remove the param. */
export type UrlParamUpdates = Record<string, string | null | undefined>;

/**
 * State kept in the URL of the current page: `setParams` changes the given
 * params, keeps the others and replaces the URL without scrolling.
 * `isPending` is true while the new page loads; inside a UrlPendingProvider
 * the transition is shared with the list it filters.
 */
export const useUrlParams = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const shared = use(UrlPendingContext);
  const [ownPending, startOwnTransition] = useTransition();
  const startTransition = shared?.startTransition ?? startOwnTransition;
  const isPending = shared?.isPending ?? ownPending;
  // A delayed update (e.g. a debounced search) must keep params changed
  // since it was scheduled, so it reads them from a ref.
  const latest = useRef(searchParams);

  useEffect(() => {
    latest.current = searchParams;
  });

  const withUpdates = (params: URLSearchParams, updates: UrlParamUpdates) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    const query = next.toString();
    return (query === "" ? pathname : `${pathname}?${query}`) as Route;
  };

  /** Link to the current page with these params changed, e.g. a sort header. */
  const hrefFor = (updates: UrlParamUpdates) =>
    withUpdates(searchParams, updates);

  /** Returns false when the URL would not change, so nothing is navigated. */
  const setParams = (updates: UrlParamUpdates) => {
    const href = withUpdates(latest.current, updates);
    if (href === withUpdates(latest.current, {})) {
      return false;
    }
    startTransition(() => router.replace(href, { scroll: false }));
    return true;
  };

  return { searchParams, hrefFor, setParams, isPending };
};
