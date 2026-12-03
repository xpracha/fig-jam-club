import type { Route } from "next";
import Link from "next/link";
import { Fragment } from "react";
import type { ReactNode } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export interface Crumb<RouteType extends string = string> {
  label: ReactNode;
  href?: Route<RouteType>;
}

interface PageBreadcrumbsProps<RouteType extends string> {
  items: Crumb<RouteType>[];
  className?: string;
}

// CrumbContent — one breadcrumb as the current page, a link or plain text
const CrumbContent = <RouteType extends string>({
  crumb,
  isCurrent,
}: {
  crumb: Crumb<RouteType>;
  isCurrent: boolean;
}) => {
  if (isCurrent) {
    return <BreadcrumbPage>{crumb.label}</BreadcrumbPage>;
  }
  if (crumb.href) {
    return (
      <BreadcrumbLink render={<Link href={crumb.href} />}>
        {crumb.label}
      </BreadcrumbLink>
    );
  }
  return <span>{crumb.label}</span>;
};

// PageBreadcrumbs — breadcrumb trail ending in the current page
export const PageBreadcrumbs = <RouteType extends string>({
  items,
  className,
}: PageBreadcrumbsProps<RouteType>) => (
  <Breadcrumb className={className}>
    <BreadcrumbList>
      {items.map((crumb, index) => (
        <Fragment key={index}>
          {index > 0 && <BreadcrumbSeparator />}
          <BreadcrumbItem>
            <CrumbContent
              crumb={crumb}
              isCurrent={index === items.length - 1}
            />
          </BreadcrumbItem>
        </Fragment>
      ))}
    </BreadcrumbList>
  </Breadcrumb>
);
