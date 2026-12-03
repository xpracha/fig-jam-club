import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";

interface NotFoundStateProps {
  badge?: ReactNode;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
}

// NotFoundState — centered 404 message with optional badge and actions
export const NotFoundState = ({
  badge = "404",
  title,
  description,
  actions,
}: NotFoundStateProps) => (
  <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
    <Badge variant="punch" raised>
      {badge}
    </Badge>
    <h1 className="type-heading-xl">{title}</h1>
    <p className="type-body text-muted-foreground">{description}</p>
    {actions && (
      <div className="flex flex-wrap justify-center gap-3">{actions}</div>
    )}
  </main>
);
