import type { NavItem } from "./nav-items";
import { NavLink } from "./nav-link";

interface MainNavigationProps {
  items: NavItem[];
}

export const MainNavigation = ({ items }: MainNavigationProps) => (
  <nav aria-label="Main">
    <ul className="flex gap-1">
      {items.map((item) => (
        <li key={item.href}>
          <NavLink href={item.href}>{item.label}</NavLink>
        </li>
      ))}
    </ul>
  </nav>
);
