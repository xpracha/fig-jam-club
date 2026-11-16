import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

const badgeVariants = cva(
  "group/badge rounded-control type-tag focus-visible:ring-ring/50 inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden px-2 py-1 whitespace-nowrap focus-visible:ring-3 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        /** Tinted primary — "You: Bass", generic info. */
        default: "bg-primary-soft text-primary-soft-foreground",
        /** Solid primary — inverted badges. */
        solid: "bg-primary text-primary-foreground",
        /** Gold — highlights. */
        cta: "bg-cta-soft text-cta-soft-foreground",
        /** Solid gold — "You · #1" sticker. */
        highlight: "bg-cta text-cta-foreground",
        /** Berry — urgent callouts, "Needs: Drums". */
        punch: "bg-punch-soft text-punch-soft-foreground",
        success: "bg-success-soft text-success-soft-foreground",
        destructive: "bg-destructive-soft text-destructive-soft-foreground",
        neutral: "bg-muted text-muted-foreground",
      },
      /** Raised = neo-brutalist sticker look (border + small offset shadow). */
      raised: {
        true: "edge border-border shadow-elevation-sm",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      raised: false,
    },
  }
);

/**
 * A <span> by default. Use `render` to output another element,
 * e.g. <Badge render={<a href="/sessions/1" />}>On setlist</Badge>.
 */
const Badge = ({
  className,
  variant = "default",
  raised = false,
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) =>
  useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      { className: cn(badgeVariants({ variant, raised }), className) },
      props
    ),
    render,
    // Exposed as data-slot / data-variant attributes on the element.
    state: { slot: "badge", variant },
  });

export { Badge, badgeVariants };
