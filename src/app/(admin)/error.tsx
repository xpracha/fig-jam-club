"use client";

import { PageErrorState } from "@/components/page-error-state";

// AdminErrorPage — an error thrown in the (admin) group, under its layout's header
const AdminErrorPage = ({ retry }: { error: unknown; retry: () => void }) => (
  <PageErrorState retry={retry} />
);

export default AdminErrorPage;
