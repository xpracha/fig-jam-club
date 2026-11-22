/**
 * Is the nav link pointing to `href` active on the current `pathname`?
 */
export const isActivePath = (pathname: string, href: string): boolean =>
  pathname === href || pathname.startsWith(`${href}/`);
