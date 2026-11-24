import { cn } from "cn";

interface SiteFooterProps {
  className?: string;
}

export const SiteFooter = ({ className }: SiteFooterProps) => (
  <footer
    className={cn(
      "text-muted-foreground border-foreground/10 flex flex-col gap-1 border-t px-4 py-6 text-xs sm:flex-row sm:justify-between sm:px-6",
      className
    )}
  >
    <p>FI-g Jam Club · Faculty of Informatics, Masaryk University</p>
    <p>PV247 team project</p>
  </footer>
);
