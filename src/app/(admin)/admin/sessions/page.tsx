import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";
import { ManagedSessionsFilterForm } from "@/modules/sessions/components/manage/managed-sessions-filters";
import { ManagedSessionsTable } from "@/modules/sessions/components/manage/managed-sessions-table";
import { NEW_SESSION_HREF } from "@/modules/sessions/routes";
import { parseManagedSessionsFilters } from "@/modules/sessions/schemas";
import { listSessionsForManagement } from "@/modules/sessions/server";
import { canManageSessions } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "Sessions · FI-g Jam Club" };

type AdminSessionsPageProps = PageProps<"/admin/sessions">;

// Reads the filters from the URL, so it renders per request behind a skeleton.
const AdminSessionsContent = async ({
  searchParams,
}: AdminSessionsPageProps) => {
  const user = await getCurrentUser();
  if (!(user && canManageSessions(user.role))) {
    notFound();
  }
  const filters = parseManagedSessionsFilters(await searchParams);
  // "Upcoming" depends on the time of the request (cacheComponents).
  await connection();
  const result = await listSessionsForManagement(filters, user, new Date());

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 id="sessions-heading" className="type-heading-xl">
            Sessions
          </h1>
          <p className="text-muted-foreground text-sm">
            {result.total} {result.total === 1 ? "session" : "sessions"}
          </p>
        </div>
        <ButtonLink href={NEW_SESSION_HREF} variant="cta">
          New session
        </ButtonLink>
      </div>
      <ManagedSessionsFilterForm filters={filters} />
      <ManagedSessionsTable
        result={result}
        filters={filters}
        labelledBy="sessions-heading"
      />
    </>
  );
};

// Where managers and admins create and manage jam sessions (#55).
export default function AdminSessionsPage(props: AdminSessionsPageProps) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <>
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-96 w-full" />
          </>
        }
      >
        <AdminSessionsContent {...props} />
      </Suspense>
    </main>
  );
}
