import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="font-heading text-2xl font-semibold">FI-g Jam Club</h1>
      <Button>Join a jam</Button>
    </main>
  );
}
