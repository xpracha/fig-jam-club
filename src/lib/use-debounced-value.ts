import { useEffect, useState } from "react";

// useDebouncedValue — `value` once it hasn't changed for `delayMs`, e.g. a
// search field's text, so a search runs when the user stops typing
export const useDebouncedValue = <T>(value: T, delayMs: number): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
};
