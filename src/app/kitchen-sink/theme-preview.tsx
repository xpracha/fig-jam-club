"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

const THEMES = [
  { id: "default", label: "Figma tokens (neo-brutalist)" },
  { id: "soft", label: "Soft (mock-ups)" },
] as const;

type ThemeId = (typeof THEMES)[number]["id"];

/**
 * Wraps the kitchen sink and sets data-theme on it. The [data-theme="soft"]
 * block in globals.css overrides the semantic tokens, and every component
 * restyles itself, with no component code involved.
 */
export const ThemePreview = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<ThemeId>("default");

  return (
    <div
      data-theme={theme === "default" ? undefined : theme}
      className="bg-background text-foreground min-h-dvh"
    >
      <div className="border-border bg-background/95 sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b-(length:--border-w) px-4 py-3 backdrop-blur sm:px-6">
        <span className="text-muted-foreground mr-2 font-mono text-xs uppercase">
          Theme
        </span>
        {THEMES.map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={theme === t.id ? "default" : "outline"}
            aria-pressed={theme === t.id}
            onClick={() => setTheme(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>
      {children}
    </div>
  );
};
