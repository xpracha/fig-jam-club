import Link from "next/link";

/** Club logo: the "F" badge + name, always linking to the home page. */
export const Logo = () => (
  <Link
    href="/"
    className="rounded-control focus-ring flex shrink-0 items-center gap-3"
  >
    <span
      aria-hidden
      className="rounded-control edge border-border bg-primary font-display text-primary-foreground shadow-elevation-sm flex size-9 items-center justify-center text-lg font-extrabold"
    >
      F
    </span>
    <span className="type-heading-md whitespace-nowrap">FI-g Jam Club</span>
  </Link>
);
