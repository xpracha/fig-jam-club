import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { AllUsersCard } from "@/modules/users/components/all-users-card";
import { PendingUsersCard } from "@/modules/users/components/pending-users-card";
import { canManageUsers } from "@/modules/users/permissions";
import { getCurrentUser, listUsers } from "@/modules/users/server";

export const metadata: Metadata = { title: "Users · FI-g Jam Club" };

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!(user && canManageUsers(user.role))) {
    notFound();
  }
  const users = await listUsers();
  const pending = users.filter((u) => u.status === "PENDING");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <h1 className="type-heading-xl">Users</h1>
        {pending.length > 0 && (
          <Badge variant="cta">{pending.length} waiting for approval</Badge>
        )}
      </div>

      <PendingUsersCard users={pending} />
      <AllUsersCard users={users} currentUserId={user.id} />
    </main>
  );
}
