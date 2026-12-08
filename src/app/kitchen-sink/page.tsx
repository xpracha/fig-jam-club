import { ChevronDownIcon, PlusIcon, XIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { MonthCalendar } from "@/components/calendar/month-calendar";
import {
  TableEmpty,
  TableSkeleton,
} from "@/components/data-table/table-states";
import { FilterBar } from "@/components/filters/filter-bar";
import { FilterMenu } from "@/components/filters/filter-menu";
import { FilterToggle } from "@/components/filters/filter-toggle";
import { NotFoundState } from "@/components/not-found-state";
import { PageBreadcrumbs } from "@/components/page-breadcrumbs";
import { PageContainer } from "@/components/page-container";
import { PasswordInput } from "@/components/password-input";
import { SearchBar } from "@/components/search-bar";
import { SetlistRow } from "@/components/setlist-row";
import { SiteFooter } from "@/components/site-footer";
import { AuthButtons } from "@/components/site-header/auth-buttons";
import { MainNavigation } from "@/components/site-header/main-navigation";
import { SiteHeader } from "@/components/site-header/site-header";
import { SlotCard } from "@/components/slot/slot-card";
import { SlotChip } from "@/components/slot/slot-chip";
import type { Slot, SlotPerson } from "@/components/slot/slot-state";
import { SongCover } from "@/components/song-cover";
import { Alert } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { NumberStepper } from "@/components/ui/number-stepper";
import { Separator } from "@/components/ui/separator";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { VoteButton } from "@/components/vote-button";
import { SessionStateBadge } from "@/modules/sessions/components/session-state-badge";
import { SessionStatusBadge } from "@/modules/sessions/components/session-status-badge";
import type { SessionState } from "@/modules/sessions/types";
import { AgendaTabs } from "@/modules/songs/components/agenda-tabs";
import {
  RowNumber,
  SongInfo,
  SongTable,
  SongTableSkeleton,
} from "@/modules/songs/components/song-table";
import type { SongTableColumn } from "@/modules/songs/components/song-table";
import { parseAgendaParams } from "@/modules/songs/schemas";
import { getAppNav } from "@/modules/users/app-nav";
import { UserMenu } from "@/modules/users/components/user-menu";
import { UserStatusBadge } from "@/modules/users/components/user-status-badge";
import { ACCOUNT_STATUSES } from "@/modules/users/types";

import { PaginationDemo, SortableTableDemo } from "./data-table-demo";
import { Group, Labeled, Row, Section, TypeSample } from "./layout-helpers";
import {
  OverlayDemos,
  SelectDemo,
  SongPickerDialogDemo,
} from "./overlay-demos";
import { ToastDemo } from "./toast-demo";

export const metadata: Metadata = { title: "Kitchen sink · FI-g Jam Club" };

// Class names are written out in full (not built with `bg-${name}`) because
// Tailwind only generates classes it can find literally in the source.
const SWATCHES = [
  { token: "background", className: "bg-background" },
  { token: "card", className: "bg-card" },
  { token: "muted", className: "bg-muted" },
  { token: "foreground", className: "bg-foreground" },
  { token: "primary", className: "bg-primary" },
  { token: "primary-soft", className: "bg-primary-soft" },
  { token: "cta", className: "bg-cta" },
  { token: "cta-soft", className: "bg-cta-soft" },
  { token: "punch", className: "bg-punch" },
  { token: "punch-soft", className: "bg-punch-soft" },
  { token: "success", className: "bg-success" },
  { token: "success-soft", className: "bg-success-soft" },
  { token: "warning", className: "bg-warning" },
  { token: "warning-soft", className: "bg-warning-soft" },
  { token: "info", className: "bg-info" },
  { token: "info-soft", className: "bg-info-soft" },
  { token: "destructive", className: "bg-destructive" },
  { token: "destructive-soft", className: "bg-destructive-soft" },
];

const BADGE_VARIANTS = [
  "default",
  "solid",
  "cta",
  "highlight",
  "punch",
  "success",
  "destructive",
  "neutral",
] as const;

const SESSION_STATES: SessionState[] = [
  "DRAFT",
  "SIGNUPS_OPEN",
  "SIGNUPS_CLOSED",
  "FINISHED",
  "CANCELLED",
];

const SONG = {
  id: "song-2",
  title: "Song 2",
  artist: "Blur",
  album: "Blur",
  genre: "Britpop",
  coverUrl: null,
};

const SONG_PARAMS = parseAgendaParams({});

const SONG_COLUMNS: SongTableColumn[] = [
  { label: "#" },
  { label: "Song" },
  { label: "Votes", hide: "sm" },
];

const jakub = { id: "u1", name: "Jakub", surname: "Veselý" };
const tomas = { id: "u2", name: "Tomáš", surname: "Kovář" };
const me = { id: "me", name: "Ninka", surname: "Nováková", isViewer: true };
const eva = { id: "u3", name: "Eva", surname: "Malá" };
const peter = { id: "u4", name: "Peter", surname: "Horváth" };
const lucia = { id: "u5", name: "Lucia", surname: "Rybárová" };

// A song's lineup: Vocals, Guitar, Bass, Keys, Drums (one place each).
const lineup = (bass: SlotPerson, drums?: SlotPerson): Slot[] => [
  { instrument: "Vocals", capacity: 1, players: [eva] },
  { instrument: "Guitar", capacity: 1, players: [tomas] },
  { instrument: "Bass", capacity: 1, players: [bass] },
  { instrument: "Keys", capacity: 1, players: [peter] },
  { instrument: "Drums", capacity: 1, players: drums ? [drums] : [] },
];

export default function KitchenSinkPage() {
  // Dev-only design reference: a 404 in any production build.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <>
      <PageContainer className="gap-20">
        <header className="flex flex-col gap-4">
          <p className="type-mono text-muted-foreground">
            Design system · v0.1
          </p>
          <h1 className="type-display">Dorm noise to stage riot</h1>
          <p className="type-body text-muted-foreground max-w-2xl">
            Every component the app uses, in every state. Tokens live in{" "}
            <code className="text-foreground font-mono">
              src/app/globals.css
            </code>
            , so restyling the app means editing that one file.
          </p>
        </header>

        <Group title="Primitives">
          <Section title="Colour tokens">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {SWATCHES.map((s) => (
                <div key={s.token} className="flex flex-col gap-1.5">
                  <div
                    className={`rounded-control edge border-border h-16 ${s.className}`}
                  />
                  <span className="font-mono text-xs">{s.token}</span>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Typography">
            <div className="flex flex-col gap-4">
              <TypeSample name="type-display">
                <p className="type-display">Jam night</p>
              </TypeSample>
              <TypeSample name="type-heading-xl">
                <p className="type-heading-xl">Upcoming sessions</p>
              </TypeSample>
              <TypeSample name="type-heading-lg">
                <p className="type-heading-lg">Britpop Night</p>
              </TypeSample>
              <TypeSample name="type-heading-md">
                <p className="type-heading-md">Setlist</p>
              </TypeSample>
              <TypeSample name="type-heading-sm">
                <p className="type-heading-sm">Song 2</p>
              </TypeSample>
              <TypeSample name="type-body">
                <p className="type-body">
                  Learn the songs before the jam: keys, tempo and materials are
                  published in advance.
                </p>
              </TypeSample>
              <TypeSample name="type-body-sm">
                <p className="type-body-sm">
                  Sign-ups close 24 h before the session.
                </p>
              </TypeSample>
              <TypeSample name="type-mono">
                <p className="type-mono">Key E · 130 BPM · Room A217</p>
              </TypeSample>
              <TypeSample name="type-tag">
                <p className="type-tag">Drummer needed</p>
              </TypeSample>
            </div>
          </Section>
          <Section title="Buttons">
            <Row label="Variants">
              <Button>Primary</Button>
              <Button variant="cta">Sign up</Button>
              <Button variant="outline">Join queue</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Sign out</Button>
              <Button variant="link">Link</Button>
              <Button variant="vote" size="sm" aria-pressed>
                Vote (pressed)
              </Button>
            </Row>
            <Row label="Sizes">
              <Button size="sm">Small</Button>
              <Button>Default</Button>
              <Button size="lg">Large</Button>
              <Button disabled>Disabled</Button>
            </Row>
            <Row label="Control sizes (level with an Input)">
              <Input aria-label="Next to a button" className="w-40" />
              <Button size="control" variant="outline">
                Control
              </Button>
              <Button size="icon-control" variant="outline" aria-label="Clear">
                <XIcon aria-hidden />
              </Button>
            </Row>
            <Row label="Icons (data-icon trims the padding)">
              <Button>
                <PlusIcon aria-hidden data-icon="inline-start" />
                Add song
              </Button>
              <Button variant="outline">
                Genre: All
                <ChevronDownIcon aria-hidden data-icon="inline-end" />
              </Button>
              <Button disabled>
                <Spinner data-icon="inline-start" />
                Saving…
              </Button>
            </Row>
            <Row label="Button link (a link that looks like a button)">
              <ButtonLink href="/sessions" variant="cta">
                See all sessions
              </ButtonLink>
              <ButtonLink href="/" variant="outline">
                Back to home
              </ButtonLink>
            </Row>
          </Section>
          <Section title="Badges">
            <Row label="Flat">
              {BADGE_VARIANTS.map((v) => (
                <Badge key={v} variant={v}>
                  {v}
                </Badge>
              ))}
            </Row>
            <Row label="Raised">
              {BADGE_VARIANTS.map((v) => (
                <Badge key={v} variant={v} raised>
                  {v}
                </Badge>
              ))}
            </Row>
          </Section>
          <Section title="Avatars">
            <Row label="Avatars">
              <Avatar size="sm">
                <AvatarFallback>N</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback>T</AvatarFallback>
              </Avatar>
              <Avatar size="lg">
                <AvatarFallback>J</AvatarFallback>
              </Avatar>
            </Row>
          </Section>
          <Section title="Card">
            <Card className="max-w-md">
              <CardHeader>
                <CardTitle>Britpop Night</CardTitle>
                <CardDescription>Thu 4 Dec · 19:00 · Room A217</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="success">Sign-ups open</Badge>
                  <Badge variant="neutral">12 places left</Badge>
                </div>
              </CardContent>
              <CardFooter>
                <div className="flex w-full justify-end gap-2">
                  <Button variant="outline" size="sm">
                    Details
                  </Button>
                  <Button variant="cta" size="sm">
                    Join session
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </Section>
          <Section title="Separator">
            <div className="flex max-w-md flex-col gap-3">
              <p>Setlist</p>
              <Separator />
              <div className="flex h-5 items-center gap-3 text-sm">
                Key E
                <Separator orientation="vertical" />
                130 BPM
                <Separator orientation="vertical" />
                Room A217
              </div>
            </div>
          </Section>
        </Group>

        <Group title="Forms">
          <Section title="Form controls">
            <div className="grid max-w-md gap-5">
              <div className="grid gap-2">
                <Label htmlFor="ks-name">Label</Label>
                <Input id="ks-name" placeholder="Placeholder" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ks-small">Small (inline row edits)</Label>
                <Input id="ks-small" size="sm" placeholder="h-9" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ks-invalid">Invalid</Label>
                <Input
                  id="ks-invalid"
                  aria-invalid
                  defaultValue="not-an-email"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ks-disabled">Disabled</Label>
                <Input
                  id="ks-disabled"
                  disabled
                  placeholder="Can't touch this"
                />
              </div>
              <Field data-invalid>
                <FieldLabel htmlFor="ks-field">
                  Field (label + description + error)
                </FieldLabel>
                <Input id="ks-field" aria-invalid />
                <FieldDescription>
                  Helper text under the control
                </FieldDescription>
                <FieldError>Validation message</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="ks-textarea">Textarea</FieldLabel>
                <Textarea
                  id="ks-textarea"
                  defaultValue="Grows with its content."
                />
              </Field>
              <Row label="Checkbox">
                {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- Base UI checkbox renders a button inside the label */}
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox defaultChecked />
                  Checked
                </label>
                {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- Base UI checkbox renders a button inside the label */}
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox />
                  Unchecked
                </label>
              </Row>
              <Field>
                <FieldLabel htmlFor="ks-password">Password</FieldLabel>
                <PasswordInput id="ks-password" defaultValue="hunter22" />
              </Field>
              <Field className="w-fit">
                <FieldLabel htmlFor="ks-native-select">
                  Native select
                </FieldLabel>
                <NativeSelect id="ks-native-select" defaultValue="member">
                  <NativeSelectOption value="member">Member</NativeSelectOption>
                  <NativeSelectOption value="manager">
                    Session manager
                  </NativeSelectOption>
                  <NativeSelectOption value="admin">Admin</NativeSelectOption>
                </NativeSelect>
              </Field>
              <Row label="Toggle group (several choices)">
                <ToggleGroup
                  multiple
                  defaultValue={["drums"]}
                  aria-label="Instruments"
                >
                  <ToggleGroupItem value="drums">Drums</ToggleGroupItem>
                  <ToggleGroupItem value="bass">Bass</ToggleGroupItem>
                  <ToggleGroupItem value="vocals">Vocals</ToggleGroupItem>
                </ToggleGroup>
              </Row>
              <Row label="Stepper">
                <NumberStepper label="Capacity" defaultValue={1} min={1} />
              </Row>
              <Row label="Stepper, typed (0–500)">
                <NumberStepper
                  label="Listener capacity"
                  defaultValue={40}
                  max={500}
                />
              </Row>
            </div>
          </Section>
          <Section title="Select">
            <SelectDemo />
          </Section>
        </Group>

        <Group title="Feedback">
          <Section title="Messages">
            <Row label="Alert (inline)">
              <div className="grid w-full max-w-md gap-2">
                <Alert variant="error">
                  Couldn&apos;t sign you up – the slot is full
                </Alert>
                <Alert variant="success">Signed up for Drums on song 3</Alert>
                <Alert variant="warning">
                  You were moved to the substitute queue
                </Alert>
                <Alert variant="info">Sign-ups open on Monday</Alert>
              </div>
            </Row>
            <Row label="Toast">
              <ToastDemo />
            </Row>
          </Section>
          <Section title="Overlays">
            <OverlayDemos />
            <Row label="Song picker">
              <SongPickerDialogDemo />
            </Row>
          </Section>
          <Section title="Loading">
            <Row label="Skeleton">
              <Skeleton shape="circle" className="size-10" />
              <Skeleton className="h-11 w-48" />
              <Skeleton className="h-8 w-16" />
            </Row>
            <Row label="Spinner">
              <Spinner />
            </Row>
            <Row label="Skeleton text (keeps the line height)">
              <p className="type-heading-md">
                <SkeletonText className="w-40" />
              </p>
              <p className="text-sm">
                <SkeletonText className="w-56" />
              </p>
            </Row>
            <Labeled label="Table skeleton">
              <TableSkeleton
                columns={["Title", "Date", "Status", ""]}
                rows={3}
              />
            </Labeled>
            <Labeled label="Song table skeleton">
              <SongTableSkeleton />
            </Labeled>
          </Section>
          <Section title="Empty states">
            <Labeled label="Empty table">
              <SongTable
                caption="Suggestions"
                columns={SONG_COLUMNS}
                params={SONG_PARAMS}
              >
                <TableEmpty colSpan={SONG_COLUMNS.length}>
                  No songs match your search.
                </TableEmpty>
              </SongTable>
            </Labeled>
            <Labeled label="Empty list">
              <p className="type-body text-muted-foreground">
                No sessions this month.
              </p>
            </Labeled>
            <Labeled label="Empty (a list with nothing in it yet)">
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No upcoming jams</EmptyTitle>
                  <EmptyDescription>
                    You are not signed up for any upcoming session.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <ButtonLink href="/sessions" variant="cta">
                    Browse sessions
                  </ButtonLink>
                </EmptyContent>
              </Empty>
            </Labeled>
            <p className="text-muted-foreground text-sm">
              The 404 page (NotFoundState) is at the bottom: it is a whole page.
            </p>
          </Section>
        </Group>

        <Group title="Navigation">
          <Section title="Breadcrumbs">
            <Row label="PageBreadcrumbs">
              <PageBreadcrumbs
                items={[
                  { label: "Manage sessions", href: "/admin/sessions" },
                  { label: "Britpop Night", href: "/sessions" },
                  { label: "Edit" },
                ]}
              />
            </Row>
            <Row label="Breadcrumb primitives">
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink href="/sessions">Sessions</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Britpop Night</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </Row>
          </Section>
          <Section title="Tabs">
            <Row label="Tabs (in-page panels)">
              <Tabs defaultValue="agenda">
                <TabsList>
                  <TabsTrigger value="agenda">From song agenda</TabsTrigger>
                  <TabsTrigger value="deezer">Search Deezer</TabsTrigger>
                  <TabsTrigger value="manual">Add manually</TabsTrigger>
                </TabsList>
                <TabsContent value="agenda">Agenda panel</TabsContent>
                <TabsContent value="deezer">Deezer panel</TabsContent>
                <TabsContent value="manual">Manual panel</TabsContent>
              </Tabs>
            </Row>
            <Row label="Agenda tabs (links between pages)">
              <AgendaTabs
                active="suggestions"
                counts={{ suggestions: 19, "on-setlist": 13, played: 8 }}
              />
            </Row>
          </Section>
          <Section title="Search and filters">
            <p className="text-muted-foreground text-sm">
              They keep their values in the URL of the current page, so they
              work here too. A filter applies on click; an active one is filled
              and can be cleared with its ✕, with All or by picking it again.
            </p>
            <Row label="Show">
              <ButtonLink
                href="/kitchen-sink?genre=Rock&upcoming=1"
                variant="outline"
                size="sm"
                scroll={false}
              >
                Filters on
              </ButtonLink>
              <ButtonLink
                href="/kitchen-sink"
                variant="outline"
                size="sm"
                scroll={false}
              >
                Filters off
              </ButtonLink>
            </Row>
            <Suspense fallback={<Skeleton className="h-18 w-full" />}>
              <FilterBar
                clearParams={["q", "genre", "upcoming"]}
                search={
                  <SearchBar
                    label="Search"
                    placeholder="Search by title or artist…"
                  />
                }
              >
                <FilterMenu
                  label="Genre"
                  param="genre"
                  options={[
                    { value: "Rock", label: "Rock" },
                    { value: "Funk", label: "Funk" },
                    { value: "Soul", label: "Soul" },
                  ]}
                />
                <FilterToggle label="Only upcoming" param="upcoming" />
              </FilterBar>
            </Suspense>
          </Section>
        </Group>

        <Group title="Data">
          <Section title="Table">
            <Card className="max-w-2xl">
              <Table aria-label="Club inventory">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Instrument</TableHead>
                    <TableHead scope="col">Quantity</TableHead>
                    <TableHead scope="col">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableHead scope="row">Guitar</TableHead>
                    <TableCell>2</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm">
                          Edit
                        </Button>
                        <Button variant="destructive" size="sm">
                          Remove
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  <TableRow data-state="inactive">
                    <TableHead scope="row">
                      <span className="flex items-center gap-2">
                        Violin <Badge variant="neutral">Removed</Badge>
                      </span>
                    </TableHead>
                    <TableCell>1</TableCell>
                    <TableCell />
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
          </Section>
          <Section title="Sortable table">
            <p className="text-muted-foreground text-sm">
              Click a header to sort, again to reverse. The sort is in{" "}
              <code>?sort=&amp;dir=</code>, so it works here too.
            </p>
            <Suspense fallback={<TableSkeleton columns={["", "", "", ""]} />}>
              <SortableTableDemo />
            </Suspense>
          </Section>
          <Section title="Pagination">
            <p className="text-muted-foreground text-sm">
              Local state for lists in a dialog; list pages use{" "}
              <code>UrlPagination</code>, which keeps the page in{" "}
              <code>?page=</code>. <code>paginate()</code> cuts a list in memory
              into pages.
            </p>
            <PaginationDemo />
          </Section>
          <Section title="Song table">
            <SongTable
              caption="Suggestions"
              columns={SONG_COLUMNS}
              params={SONG_PARAMS}
            >
              <TableRow>
                <RowNumber value={1} />
                <TableCell className="whitespace-normal max-md:w-full max-md:max-w-0">
                  <SongInfo song={SONG} />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <VoteButton count={14} voted={false} />
                </TableCell>
              </TableRow>
              <TableRow>
                <RowNumber value={2} />
                <TableCell className="whitespace-normal max-md:w-full max-md:max-w-0">
                  <SongInfo
                    song={{
                      ...SONG,
                      id: "song-wonderwall",
                      title: "Wonderwall",
                      artist: "Oasis",
                      album: null,
                    }}
                  />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <VoteButton count={9} voted />
                </TableCell>
              </TableRow>
            </SongTable>
          </Section>
        </Group>

        <Group title="Domain components">
          <Section title="Status badges">
            <Row label="Session status (lists, cards)">
              {SESSION_STATES.map((state) => (
                <SessionStatusBadge key={state} status={state} />
              ))}
            </Row>
            <Row label="Session state (editor)">
              {SESSION_STATES.map((state) => (
                <SessionStateBadge key={state} state={state} />
              ))}
            </Row>
            <Row label="User status">
              {ACCOUNT_STATUSES.map((status) => (
                <UserStatusBadge key={status} status={status} />
              ))}
            </Row>
          </Section>
          <Section title="Song cover">
            <Row label="Placeholder (no cover) · sm and md">
              <SongCover songId="song-2" size="sm" />
              <SongCover songId="song-2" />
              <SongCover songId="wonderwall" />
              <SongCover songId="valerie" />
            </Row>
          </Section>
          <Section title="Vote button">
            <Row label="Not voted · voted">
              <VoteButton count={14} voted={false} />
              <VoteButton count={14} voted />
            </Row>
          </Section>
          <Section title="Setlist rows">
            <div className="flex flex-col gap-3">
              <SetlistRow
                position={2}
                title="Song 2"
                artist="Blur"
                songKey="E"
                bpm={130}
                slots={lineup(jakub)}
                href="/sessions"
              />
              <SetlistRow
                position={2}
                title="Song 2"
                artist="Blur"
                songKey="E"
                bpm={130}
                slots={lineup(me)}
                href="/sessions"
              />
              <SetlistRow
                position={7}
                title="A really long song title that has to truncate nicely on phones"
                artist="Some Band With A Long Name"
                songKey="F#m"
                bpm={92}
                slots={lineup(jakub, lucia)}
              />
            </div>
          </Section>
          <Section title="Slot cards">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Labeled label="open">
                <SlotCard instrument="Drums" capacity={1} players={[]} />
              </Labeled>
              <Labeled label="full">
                <SlotCard
                  instrument="Drums"
                  capacity={1}
                  players={[jakub]}
                  queue={[tomas]}
                />
              </Labeled>
              <Labeled label="mine">
                <SlotCard instrument="Drums" capacity={1} players={[me]} />
              </Labeled>
              <Labeled label="queued">
                <SlotCard
                  instrument="Drums"
                  capacity={1}
                  players={[jakub]}
                  queue={[me, tomas]}
                />
              </Labeled>
              <Labeled label="manager">
                <SlotCard
                  instrument="Drums"
                  capacity={1}
                  players={[jakub]}
                  manageable
                />
              </Labeled>
              <Labeled label="multi-capacity">
                <SlotCard
                  instrument="Vocals"
                  capacity={3}
                  players={[jakub, tomas]}
                />
              </Labeled>
            </div>
          </Section>
          <Section title="Slot chips">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <SlotChip instrument="Guitar" />
              <SlotChip instrument="Guitar" players={[tomas]} />
              <SlotChip instrument="Guitar" players={[me]} />
              <SlotChip
                instrument="Guitar"
                players={[tomas]}
                queue={[jakub, eva]}
              />
              <SlotChip
                instrument="Guitar"
                players={[tomas]}
                queue={[me, jakub]}
              />
              <SlotChip
                instrument="Guitar"
                capacity={3}
                players={[tomas, me]}
              />
            </div>
          </Section>
          <Section title="Month calendar">
            <MonthCalendar
              month={{ year: 2026, month: 10 }}
              today="2026-10-15"
              renderDay={(day) =>
                day.date === "2026-10-14" || day.date === "2026-10-28" ? (
                  <span className="rounded-control bg-primary-soft text-primary-soft-foreground px-2 py-1 text-xs font-semibold">
                    Event
                  </span>
                ) : null
              }
            />
          </Section>
        </Group>
      </PageContainer>

      <section className="flex flex-col gap-6 pb-16">
        <h2 className="type-heading-lg mx-auto w-full max-w-6xl px-4 sm:px-6">
          Page chrome
        </h2>
        <Labeled
          label="anonymous (landing, no links)"
          className="overflow-x-auto [&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader actions={<AuthButtons />} />
        </Labeled>
        <Labeled
          label="signed in · pending"
          className="overflow-x-auto [&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader
            nav={<MainNavigation items={getAppNav(undefined)} />}
            actions={<UserMenu user={{ name: "Ninka" }} />}
          />
        </Labeled>
        <Labeled
          label="signed in · member"
          className="overflow-x-auto [&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader
            nav={<MainNavigation items={getAppNav("member")} />}
            actions={<UserMenu user={{ name: "Ninka" }} />}
          />
        </Labeled>
        <Labeled
          label="signed in · admin"
          className="overflow-x-auto [&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader
            nav={<MainNavigation items={getAppNav("admin")} />}
            actions={<UserMenu user={{ name: "Ninka" }} />}
          />
        </Labeled>
        <Labeled
          label="auth (login / sign up)"
          className="overflow-x-auto [&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader />
        </Labeled>
        <Labeled
          label="site footer"
          className="overflow-x-auto [&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteFooter />
        </Labeled>
        <Labeled
          label="not found state (404 page)"
          className="overflow-x-auto [&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <NotFoundState
            badge="404 · Off the setlist"
            title="Session not found"
            description="There's no session here. It may have been removed, or the link is wrong."
            actions={
              <>
                <ButtonLink href="/sessions" variant="cta">
                  See all sessions
                </ButtonLink>
                <ButtonLink href="/" variant="outline">
                  Back to home
                </ButtonLink>
              </>
            }
          />
        </Labeled>
      </section>
    </>
  );
}
