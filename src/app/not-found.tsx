import { PageNotFoundState } from "@/components/page-not-found-state";
import { AppHeader } from "@/modules/users/components/app-header";

// NotFoundPage — shown for any URL that matches no route
const NotFoundPage = () => (
  <div className="flex min-h-svh flex-col">
    <AppHeader />
    <PageNotFoundState />
  </div>
);

export default NotFoundPage;
