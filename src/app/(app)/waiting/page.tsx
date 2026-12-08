import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getSignedInUser } from "@/modules/users/server";

export const metadata: Metadata = {
  title: "Waiting for approval · FI-g Jam Club",
};

const WaitingContent = async () => {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login");
  }
  // Approved since: the club is open to them now.
  if (user.status === "APPROVED") {
    redirect("/sessions");
  }

  return (
    <Card className="max-w-lg">
      <CardContent>
        <div className="flex flex-col items-start gap-4">
          <h1 className="type-heading-xl">
            Your account is waiting for approval
          </h1>
          <p className="text-muted-foreground">
            Thanks for signing up, {user.name}! An admin will review your
            registration. Once it&apos;s approved, you can see the sessions,
            sign up for slots and suggest songs.
          </p>
          <p className="text-muted-foreground">
            Meanwhile you can fill in your profile and the instruments you play.
          </p>
          <ButtonLink href="/profile" variant="cta">
            Edit your profile
          </ButtonLink>
        </div>
      </CardContent>
    </Card>
  );
};

// What a pending account sees after logging in (AUTH-3): every other page
// but its profile sends it here (src/proxy.ts).
export default function WaitingPage() {
  return (
    <PageContainer className="items-center">
      <Suspense fallback={<Skeleton className="h-64 w-full max-w-lg" />}>
        <WaitingContent />
      </Suspense>
    </PageContainer>
  );
}
