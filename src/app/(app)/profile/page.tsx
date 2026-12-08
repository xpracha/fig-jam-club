import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PageContainer } from "@/components/page-container";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { listActiveCategories } from "@/modules/instruments/server";
import { DeleteAccountCard } from "@/modules/users/components/delete-account-card";
import { ProfileForm } from "@/modules/users/components/profile-form";
import { UserStatusBadge } from "@/modules/users/components/user-status-badge";
import { formatFullName, formatMonthYear } from "@/modules/users/format";
import { getSignedInUser, getUserProfile } from "@/modules/users/server";
import { ROLE_LABELS } from "@/modules/users/types";

export const metadata: Metadata = { title: "Profile · FI-g Jam Club" };

export default async function ProfilePage() {
  // The instruments don't depend on who is signed in: start loading them now.
  const instrumentsPromise = listActiveCategories();
  // A pending account sees its profile too (AUTH-3).
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login");
  }
  const [profile, instruments] = await Promise.all([
    getUserProfile(user.id),
    instrumentsPromise,
  ]);
  if (!profile) {
    notFound();
  }

  return (
    <PageContainer>
      <div className="flex items-center gap-3">
        <h1 className="type-heading-xl">Profile</h1>
        {profile.status === "APPROVED" ? (
          <Badge variant="success">{ROLE_LABELS[profile.role]}</Badge>
        ) : (
          <UserStatusBadge status={profile.status} />
        )}
      </div>

      <Card className="max-w-lg">
        <CardContent>
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <Avatar size="xl">
                <AvatarFallback>
                  {profile.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="type-heading-md">{formatFullName(profile)}</p>
                <p className="text-muted-foreground text-sm">
                  Member since {formatMonthYear(profile.createdAt)}
                </p>
              </div>
            </div>

            <ProfileForm
              defaultValues={{
                name: profile.name,
                surname: profile.surname,
                email: profile.email,
                instrumentIds: profile.instrumentIds,
              }}
              instruments={instruments}
            />
          </div>
        </CardContent>
      </Card>

      <DeleteAccountCard />
    </PageContainer>
  );
}
