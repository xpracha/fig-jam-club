import Image from "next/image";
import Link from "next/link";

/** Club logo: the jam jar icon + name, always linking to the home page. */
export const Logo = () => (
  <Link
    href="/"
    className="rounded-control focus-ring flex shrink-0 items-center gap-3"
  >
    {/* Decorative: the club name next to it is the link's accessible name. */}
    <Image
      src="/fjc_icon_1.png"
      alt=""
      width={40}
      height={40}
      preload
      className="size-12"
    />
    <span className="type-heading-md whitespace-nowrap">FI-g Jam Club</span>
  </Link>
);
