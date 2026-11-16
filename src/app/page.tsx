import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-4">
      <h1 className="type-display text-center">FI-g Jam Club</h1>
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="cta" size="lg">
          Join a jam
        </Button>
        {/* Navigation → ButtonLink (a real <a>), not Button. */}
        <ButtonLink href="/kitchen-sink" variant="outline" size="lg">
          Open kitchen sink
        </ButtonLink>
      </div>
    </main>
  );
}
