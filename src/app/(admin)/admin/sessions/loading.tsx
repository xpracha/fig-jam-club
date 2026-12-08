import { PageContainer } from "@/components/page-container";
import { ManagedSessionsSkeleton } from "@/modules/sessions/components/manage/managed-sessions-table";

// AdminSessionsLoadingPage — skeleton while navigating to Admin → Sessions
const AdminSessionsLoadingPage = () => (
  <PageContainer aria-busy>
    <output className="sr-only">Loading sessions…</output>
    <ManagedSessionsSkeleton />
  </PageContainer>
);

export default AdminSessionsLoadingPage;
