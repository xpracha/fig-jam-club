"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useUrlParams } from "@/lib/use-url-params";

const SEARCH_DELAY_MS = 300;

interface SearchBarProps {
  label: string;
  placeholder?: string;
  /** The search param it keeps the text in. */
  paramName?: string;
  className?: string;
}

/**
 * Search of a list or table: updates the URL while typing (after a short
 * pause), keeps the other params and goes back to the first page.
 */
export const SearchBar = ({
  label,
  placeholder,
  paramName = "q",
  className,
}: SearchBarProps) => {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { searchParams, setParams } = useUrlParams();
  const urlValue = searchParams.get(paramName) ?? "";
  const [query, setQuery] = useState(urlValue);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Searches this field sent and the URL hasn't shown yet, to tell them from
  // other navigations. Each is forgotten once it arrives, so an outside link
  // to a text searched earlier still reaches the field.
  const sent = useRef(new Set<string>());

  // A pending timer would bring the old search back after leaving the list.
  useEffect(() => () => clearTimeout(timer.current), []);
  // Another navigation changed the search (e.g. "Show it" on a duplicate
  // suggestion): show it in the field, so it can be edited or cleared.
  useEffect(() => {
    if (sent.current.delete(urlValue)) {
      return;
    }
    clearTimeout(timer.current);
    sent.current.clear();
    setQuery(urlValue);
  }, [urlValue]);

  const send = (value: string) => {
    const q = value.trim();
    if (setParams({ [paramName]: q, page: null })) {
      sent.current.add(q);
    }
  };

  const search = (value: string) => {
    setQuery(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => send(value), SEARCH_DELAY_MS);
  };

  const clear = () => {
    clearTimeout(timer.current);
    setQuery("");
    send("");
    input.current?.focus();
  };

  return (
    <search className={cn("w-full sm:max-w-md", className)}>
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <div className="flex gap-2">
          <Input
            ref={input}
            id={id}
            type="search"
            placeholder={placeholder}
            value={query}
            onChange={(event) => search(event.target.value)}
            className="[&::-webkit-search-cancel-button]:appearance-none"
          />
          {query === "" ? null : (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Clear search"
              onClick={clear}
              className="size-11 shrink-0"
            >
              <XIcon aria-hidden />
            </Button>
          )}
        </div>
      </Field>
    </search>
  );
};
