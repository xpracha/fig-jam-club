import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UrlPendingProvider, UrlPendingRegion } from "@/lib/url-pending";
import { ManagedSessionsFilterBar } from "@/modules/sessions/components/manage/managed-sessions-filters";
import {
  ManagedSessionsSkeleton,
  ManagedSessionsTable,
} from "@/modules/sessions/components/manage/managed-sessions-table";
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
        <h1 className="type-heading-xl">Sessions</h1>
        <ButtonLink href={NEW_SESSION_HREF} variant="cta">
          New session
        </ButtonLink>
      </div>
      <UrlPendingProvider>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2 id="all-sessions-title">All sessions</h2>
            </CardTitle>
            <CardDescription>
              {result.total} {result.total === 1 ? "session" : "sessions"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ManagedSessionsFilterBar />
          </CardContent>
          <UrlPendingRegion>
            <ManagedSessionsTable
              result={result}
              filters={filters}
              labelledBy="all-sessions-title"
            />
          </UrlPendingRegion>
        </Card>
      </UrlPendingProvider>
    </>
  );
};

// Where admins manage every jam session (#55, JAM-11).
export default function AdminSessionsPage(props: AdminSessionsPageProps) {
  return (
    <PageContainer>
      <Suspense fallback={<ManagedSessionsSkeleton />}>
        <AdminSessionsContent {...props} />
      </Suspense>
    </PageContainer>
  );
}
