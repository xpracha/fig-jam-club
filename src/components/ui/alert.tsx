import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import {
  CircleCheckIcon,
  InfoIcon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

const alertVariants = cva(
  "rounded-control edge flex items-start gap-2.5 px-3 py-2.5 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      /** The same colours as the toasts of each type (#82). */
      variant: {
        error:
          "border-destructive bg-destructive-soft text-destructive-soft-foreground",
        success: "border-success bg-success-soft text-success-soft-foreground",
        warning: "border-warning bg-warning-soft text-warning-soft-foreground",
        info: "border-info bg-info-soft text-info-soft-foreground",
      },
    },
    defaultVariants: { variant: "info" },
  }
);

type AlertVariant = NonNullable<VariantProps<typeof alertVariants>["variant"]>;

const ICONS: Record<AlertVariant, typeof InfoIcon> = {
  error: OctagonXIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  info: InfoIcon,
};

/**
 * An inline message on a page or in a form, coloured by its type like the
 * toasts. Errors are announced at once (role="alert"), the rest politely.
 */
const Alert = ({
  className,
  variant = "info",
  children,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof alertVariants>) => {
  const type = variant ?? "info";
  const Icon = ICONS[type];
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      data-slot="alert"
      data-variant={type}
      className={cn(alertVariants({ variant: type }), className)}
      {...props}
    >
      <Icon aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
};

export { Alert, alertVariants };
