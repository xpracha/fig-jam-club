import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy notice · FI-g Jam Club",
};

// The privacy notice the sign-up form links to (NFR-5). Open to everyone,
// signed in or not (outside the proxy matcher).
export default function PrivacyPage() {
  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>
          <h1 className="type-heading-lg">Privacy notice</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-4 text-sm leading-relaxed">
          <section className="flex flex-col gap-1">
            <h2 className="font-bold">What we store</h2>
            <p>
              Your name, surname and email, the instruments on your profile,
              your sign-ups, votes and song suggestions, when you accepted this
              notice and whether you agreed to be photographed.
            </p>
          </section>
          <section className="flex flex-col gap-1">
            <h2 className="font-bold">Why</h2>
            <p>
              To run the club&apos;s jam sessions: to approve your account, put
              you on setlists and email you when a session you signed up for
              changes or is cancelled. We do not share your data with anyone
              outside the club and send no marketing.
            </p>
          </section>
          <section className="flex flex-col gap-1">
            <h2 className="font-bold">Photos</h2>
            <p>
              The club photographs its jams. If you agreed at sign-up, photos of
              you may appear on the club&apos;s website and social media.
              Without that consent we leave you out of published photos.
            </p>
          </section>
          <section className="flex flex-col gap-1">
            <h2 className="font-bold">Your rights</h2>
            <p>
              You can see and correct your data on your profile and delete your
              account there at any time; your data is deleted with it. For
              anything else, ask a club admin.
            </p>
          </section>
          <p className="text-muted-foreground">
            <Link
              href="/signup"
              className="text-primary focus-ring rounded-control font-bold hover:underline"
            >
              Back to sign-up
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
