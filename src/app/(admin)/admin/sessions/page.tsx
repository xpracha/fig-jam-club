import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/data-table/table-states";
import { PageContainer } from "@/components/page-container";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";
import { ManagedSessionsFilterBar } from "@/modules/sessions/components/manage/managed-sessions-filters";
import { ManagedSessionsTable } from "@/modules/sessions/components/manage/managed-sessions-table";
import { NEW_SESSION_HREF } from "@/modules/sessions/routes";
import { parseManagedSessionsFilters } from "@/modules/sessions/schemas";
import { listSessionsForManagement } from "@/modules/sessions/server";
import { canOpenAdmin } from "@/modules/users/permissions";
import { getCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "Sessions · FI-g Jam Club" };

type AdminSessionsPageProps = PageProps<"/admin/sessions">;

// Reads the filters from the URL, so it renders per request behind a skeleton.
const AdminSessionsContent = async ({
  searchParams,
}: AdminSessionsPageProps) => {
  const user = await getCurrentUser();
  // Admins only: managers manage their own sessions on My sessions (JAM-11).
  if (!(user && canOpenAdmin(user.role))) {
    notFound();
  }
  const filters = parseManagedSessionsFilters(await searchParams);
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
      <ManagedSessionsFilterBar />
      <ManagedSessionsTable
        result={result}
        filters={filters}
        labelledBy="sessions-heading"
      />
    </>
  );
};

// Where admins manage every jam session (#55, JAM-11).
export default function AdminSessionsPage(props: AdminSessionsPageProps) {
  return (
    <PageContainer>
      <Suspense
        fallback={
          <>
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-9 w-full" />
            <TableSkeleton
              columns={["Title", "Date", "Status", "Slots", "Listeners", ""]}
            />
          </>
        }
      >
        <AdminSessionsContent {...props} />
      </Suspense>
    </PageContainer>
  );
}
