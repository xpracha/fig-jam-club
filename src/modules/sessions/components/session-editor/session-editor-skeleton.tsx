import { Card, CardContent } from "@/components/ui/card";

const Block = ({ className }: { className: string }) => (
  <div className={`rounded-control bg-muted animate-pulse ${className}`} />
);

/** Placeholder with the editor's layout while it loads. */
export const SessionEditorSkeleton = () => (
  <div
    aria-busy="true"
    aria-label="Loading session"
    className="flex flex-col gap-6"
  >
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <Block className="h-3 w-40" />
        <Block className="h-9 w-64" />
      </div>
      <Block className="h-10 w-72" />
    </div>
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Card>
        <CardContent>
          <div className="flex flex-col gap-4">
            {["title", "theme", "date", "venue", "capacity"].map((key) => (
              <Block key={key} className="h-11 w-full" />
            ))}
            <Block className="h-20 w-full" />
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-col gap-6">
        <Card>
          <CardContent>
            <Block className="h-48 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Block className="h-56 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
);
