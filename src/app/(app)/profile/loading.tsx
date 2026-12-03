import { Card, CardContent } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

const FIELD_LABELS = ["Name", "Email (used to log in)"];
const CHIP_PLACEHOLDERS = 5;

const ProfileLoadingPage = () => (
  <main
    aria-busy
    className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6"
  >
    <output className="sr-only">Loading profile…</output>

    <div className="flex items-center gap-3">
      <h1 className="type-heading-xl">Profile</h1>
      <Skeleton className="h-6 w-16" />
    </div>

    <Card className="max-w-lg">
      <CardContent>
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <Skeleton shape="circle" className="size-13 shrink-0" />
            <div className="flex flex-col">
              <p className="type-heading-md w-40">
                <SkeletonText />
              </p>
              <p className="w-32 text-sm">
                <SkeletonText />
              </p>
            </div>
          </div>

          {FIELD_LABELS.map((label) => (
            <div key={label} className="flex flex-col gap-2">
              <p className="font-heading text-sm font-bold">{label}</p>
              <Skeleton className="h-11" />
            </div>
          ))}

          <div className="flex flex-col gap-2">
            <p className="font-heading text-sm font-bold">Instruments I play</p>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: CHIP_PLACEHOLDERS }, (_, index) => (
                <Skeleton key={index} className="h-8 w-20" />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Skeleton className="h-10 w-20" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </CardContent>
    </Card>
  </main>
);

export default ProfileLoadingPage;
