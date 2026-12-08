"use client";

import { PageErrorState } from "@/components/page-error-state";

// AppErrorPage — an error thrown in the (app) group, under its layout's header
const AppErrorPage = ({ retry }: { error: unknown; retry: () => void }) => (
  <PageErrorState retry={retry} />
);

export default AppErrorPage;
