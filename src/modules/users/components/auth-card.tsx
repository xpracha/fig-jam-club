import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  footer: ReactNode;
  children: ReactNode;
}

export const AuthCard = ({ title, footer, children }: AuthCardProps) => (
  <Card className="w-full max-w-sm">
    <CardHeader>
      <CardTitle>
        <h1 className="type-heading-lg">{title}</h1>
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="flex flex-col gap-4">
        {children}
        <p className="text-muted-foreground text-center text-sm">{footer}</p>
      </div>
    </CardContent>
  </Card>
);
