"use client";

import { useUrlParams } from "@/lib/use-url-params";

import { Pagination } from "./pagination";

interface UrlPaginationProps {
  /** The page shown, already clamped by whoever loaded the list. */
  page: number;
  pageCount: number;
}

/** Pagination of a list page: keeps the page in `?page=`, other params stay. */
export const UrlPagination = ({ page, pageCount }: UrlPaginationProps) => {
  const { hrefFor } = useUrlParams();
  return (
    <Pagination
      page={page}
      pageCount={pageCount}
      hrefFor={(target) =>
        hrefFor({ page: target === 1 ? null : String(target) })
      }
    />
  );
};
