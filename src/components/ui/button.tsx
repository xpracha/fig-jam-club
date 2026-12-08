import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

// "Raised" = bordered + offset shadow + press effect. Shared by solid variants.
const raised = "edge border-border shadow-elevation-sm tactile";

const buttonVariants = cva(
  "group/button rounded-control font-heading aria-invalid:ring-destructive/30 focus-ring inline-flex shrink-0 items-center justify-center gap-1.5 border-transparent font-bold whitespace-nowrap select-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default aria-disabled:opacity-50 aria-invalid:ring-3 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** Main brand action. */
        default: cn(
          raised,
          "bg-primary text-primary-foreground hover:bg-primary/90"
        ),
        /** Call to action: "Sign up", "Join session". */
        cta: cn(raised, "bg-cta text-cta-foreground hover:bg-cta/85"),
        /** Neutral secondary action: "Join queue", "Leave queue". */
        outline: cn(
          raised,
          "bg-card text-card-foreground hover:bg-muted in-[.surface-inverted]:hover:bg-card/90"
        ),
        /** Soft danger: "Sign out", "Remove". */
        destructive: cn(
          raised,
          "bg-destructive-soft text-destructive-soft-foreground hover:bg-destructive/15"
        ),
        /** No chrome — nav items, low-emphasis actions. */
        ghost: "text-foreground hover:bg-muted",
        link: "text-primary underline-offset-4 hover:underline",
        /** Upvote toggle: outline, punch-coloured while aria-pressed. */
        vote: cn(
          raised,
          "bg-card text-card-foreground hover:bg-muted aria-pressed:bg-punch aria-pressed:text-punch-foreground aria-pressed:hover:bg-punch/90 min-w-14 font-mono [&_svg]:fill-current [&_svg:not([class*='size-'])]:size-2.5"
        ),
      },
      size: {
        // An icon marked data-icon="inline-start|inline-end" eats into the padding.
        default:
          "h-10 px-4 text-sm has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        sm: "h-8 px-3 text-[13px] has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        lg: "h-12 px-6 text-base has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5",
        /** Same height as <Input>: buttons next to a text field. */
        control:
          "h-11 px-4 text-sm has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-10",
        /** Square button next to an <Input> (e.g. "Clear search"). */
        "icon-control": "size-11",
        "icon-sm": "size-8",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
      },
    },
    compoundVariants: [
      { variant: "vote", size: "sm", className: "gap-1 px-2.5" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

/**
 * For ACTIONS (sign up for a slot, submit, vote). For navigating to another
 * page use <ButtonLink> from ./button-link: same look, but a real link.
 */
const Button = ({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) => (
  <ButtonPrimitive
    data-slot="button"
    data-variant={variant}
    data-size={size}
    className={cn(buttonVariants({ variant, size, className }))}
    {...props}
  />
);

export { Button, buttonVariants };
