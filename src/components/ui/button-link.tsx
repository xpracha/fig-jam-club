import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import Link from "next/link";
import type { ComponentProps } from "react";

import { buttonVariants } from "./button";

/**
 * Navigation that LOOKS like a button but IS a link (<a href>).
 *
 * Use <Button> for actions (sign up for a slot, submit a form) and
 * <ButtonLink> for going to another page. Base UI's Button rendered as a
 * link would get role="button", so screen readers would call it a button.
 */
const ButtonLink = <RouteType,>({
  className,
  variant = "default",
  size = "default",
  ...props
}: ComponentProps<typeof Link<RouteType>> &
  VariantProps<typeof buttonVariants>) => (
  <Link
    data-slot="button-link"
    className={cn(buttonVariants({ variant, size }), className)}
    {...props}
  />
);

export { ButtonLink };
