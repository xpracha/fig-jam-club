"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

/** New values of search params; null, undefined and "" remove the param. */
export type UrlParamUpdates = Record<string, string | null | undefined>;

/**
 * State kept in the URL of the current page: `setParams` changes the given
 * params, keeps the others and replaces the URL without scrolling.
 */
export const useUrlParams = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  // A delayed update (e.g. a debounced search) must keep params changed
  // since it was scheduled, so it reads them from a ref.
  const latest = useRef(searchParams);

  useEffect(() => {
    latest.current = searchParams;
  });

  /** Returns false when the URL would not change, so nothing is navigated. */
  const setParams = (updates: UrlParamUpdates) => {
    const current = latest.current.toString();
    const next = new URLSearchParams(current);
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    const query = next.toString();
    if (query === current) {
      return false;
    }
    const href = (query === "" ? pathname : `${pathname}?${query}`) as Route;
    startTransition(() => router.replace(href, { scroll: false }));
    return true;
  };

  return { searchParams, setParams };
};
