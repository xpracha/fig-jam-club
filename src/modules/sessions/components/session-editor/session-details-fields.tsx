import { useFormContext } from "react-hook-form";

import { describedBy, FormField } from "@/components/form-field";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { CLUB_TIME_ZONE } from "../../format";
import type { SessionFormInput } from "../../schemas";

const TEXT_FIELDS = [
  { name: "title", label: "Title" },
  { name: "theme", label: "Theme" },
] as const;

/** Title, theme, date, venue, capacity and description (JAM-1). */
export const SessionDetailsFields = () => {
  const {
    register,
    formState: { errors },
  } = useFormContext<SessionFormInput>();

  return (
    <Card>
      <CardHeader>
        <h2 className="type-heading-md">Session details</h2>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-4">
          {TEXT_FIELDS.map(({ name, label }) => (
            <FormField
              key={name}
              id={name}
              label={label}
              error={errors[name]?.message}
            >
              <Input
                id={name}
                aria-invalid={Boolean(errors[name])}
                aria-describedby={describedBy(name, { error: !!errors[name] })}
                {...register(name)}
              />
            </FormField>
          ))}

          <FormField
            id="startsAt"
            label="Date and time"
            hint={`${CLUB_TIME_ZONE} time`}
            error={errors.startsAt?.message}
          >
            <Input
              id="startsAt"
              type="datetime-local"
              aria-invalid={Boolean(errors.startsAt)}
              aria-describedby={describedBy("startsAt", {
                hint: true,
                error: !!errors.startsAt,
              })}
              {...register("startsAt")}
            />
          </FormField>

          <FormField id="venue" label="Venue" error={errors.venue?.message}>
            <Input
              id="venue"
              aria-invalid={Boolean(errors.venue)}
              aria-describedby={describedBy("venue", { error: !!errors.venue })}
              {...register("venue")}
            />
          </FormField>

          <FormField
            id="listenerCapacity"
            label="Listener capacity"
            hint="People who come just to listen. Room A217 holds max. 40."
            error={errors.listenerCapacity?.message}
          >
            <Input
              id="listenerCapacity"
              type="number"
              inputMode="numeric"
              min={0}
              aria-invalid={Boolean(errors.listenerCapacity)}
              aria-describedby={describedBy("listenerCapacity", {
                hint: true,
                error: !!errors.listenerCapacity,
              })}
              {...register("listenerCapacity", { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            id="description"
            label="Description"
            error={errors.description?.message}
          >
            <Textarea
              id="description"
              aria-invalid={Boolean(errors.description)}
              aria-describedby={describedBy("description", {
                error: !!errors.description,
              })}
              {...register("description")}
            />
          </FormField>
        </div>
      </CardContent>
    </Card>
  );
};
