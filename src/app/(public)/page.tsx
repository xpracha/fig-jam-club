import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4">
      <h1 className="type-display text-center">FI-g Jam Club</h1>
      <Button variant="cta" size="lg">
        Join a jam
      </Button>
    </main>
  );
}
