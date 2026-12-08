import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { MonthCalendar } from "@/components/calendar/month-calendar";
import { PageContainer } from "@/components/page-container";
import { SetlistRow } from "@/components/setlist-row";
import { AuthButtons } from "@/components/site-header/auth-buttons";
import { MainNavigation } from "@/components/site-header/main-navigation";
import { PUBLIC_NAV } from "@/components/site-header/nav-items";
import { SiteHeader } from "@/components/site-header/site-header";
import { SlotCard } from "@/components/slot/slot-card";
import { SlotChip } from "@/components/slot/slot-chip";
import type { Slot, SlotPerson } from "@/components/slot/slot-state";
import { Alert } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NumberStepper } from "@/components/ui/number-stepper";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { VoteButton } from "@/components/vote-button";
import { getAppNav } from "@/modules/users/app-nav";
import { UserMenu } from "@/modules/users/components/user-menu";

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
      <PageContainer className="gap-14">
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
          </Row>
          <Row label="Sizes">
            <Button size="sm">Small</Button>
            <Button>Default</Button>
            <Button size="lg">Large</Button>
            <Button disabled>Disabled</Button>
          </Row>
          <Row label="Vote toggle">
            <VoteButton count={14} voted={false} />
            <VoteButton count={14} voted />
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

        <Section title="Form controls">
          <div className="grid max-w-md gap-5">
            <div className="grid gap-2">
              <Label htmlFor="ks-name">Label</Label>
              <Input id="ks-name" placeholder="Placeholder" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ks-invalid">Invalid</Label>
              <Input id="ks-invalid" aria-invalid defaultValue="not-an-email" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ks-disabled">Disabled</Label>
              <Input id="ks-disabled" disabled placeholder="Can't touch this" />
            </div>
            <Field data-invalid>
              <FieldLabel htmlFor="ks-field">
                Field (label + description + error)
              </FieldLabel>
              <Input id="ks-field" aria-invalid />
              <FieldDescription>Helper text under the control</FieldDescription>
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
            <Row label="Stepper">
              <NumberStepper label="Capacity" defaultValue={1} min={1} />
            </Row>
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
          </div>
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
            <SlotChip instrument="Guitar" capacity={3} players={[tomas, me]} />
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
      </PageContainer>

      <section className="flex flex-col gap-6 pb-16">
        <h2 className="type-heading-lg mx-auto w-full max-w-6xl px-4 sm:px-6">
          Site header
        </h2>
        <Labeled
          label="anonymous (any page)"
          className="[&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader
            nav={<MainNavigation items={PUBLIC_NAV} />}
            actions={<AuthButtons />}
          />
        </Labeled>
        <Labeled
          label="signed in · pending"
          className="[&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader
            nav={<MainNavigation items={getAppNav(undefined)} />}
            actions={<UserMenu user={{ name: "Ninka" }} />}
          />
        </Labeled>
        <Labeled
          label="signed in · member"
          className="[&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader
            nav={<MainNavigation items={getAppNav("member")} />}
            actions={<UserMenu user={{ name: "Ninka" }} />}
          />
        </Labeled>
        <Labeled
          label="signed in · admin"
          className="[&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader
            nav={<MainNavigation items={getAppNav("admin")} />}
            actions={<UserMenu user={{ name: "Ninka" }} />}
          />
        </Labeled>
        <Labeled
          label="auth (login / sign up)"
          className="[&>span]:mx-auto [&>span]:w-full [&>span]:max-w-6xl [&>span]:px-4 sm:[&>span]:px-6"
        >
          <SiteHeader />
        </Labeled>
      </section>
    </>
  );
}

// ---- Page-local layout helpers (not part of the design system) ------------

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-5">
    <h2 className="type-heading-lg">{title}</h2>
    {children}
  </section>
);

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-2">
    <span className="text-muted-foreground font-mono text-xs uppercase">
      {label}
    </span>
    <div className="flex flex-wrap items-center gap-3">{children}</div>
  </div>
);

const Labeled = ({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) => (
  <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
    <span className="text-muted-foreground font-mono text-xs uppercase">
      {label}
    </span>
    {children}
  </div>
);

const TypeSample = ({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) => (
  <div className="border-border/30 flex flex-col gap-1 border-b-(length:--border-w) border-dashed pb-3 sm:flex-row sm:items-baseline sm:gap-6">
    <span className="text-muted-foreground w-36 shrink-0 font-mono text-xs">
      {name}
    </span>
    <div className="min-w-0">{children}</div>
  </div>
);
