"use client";

import { useState } from "react";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const PasswordInput = (
  props: Omit<React.ComponentProps<typeof Input>, "type">
) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex gap-2">
      <Input {...props} type={visible ? "text" : "password"} />
      <Button
        type="button"
        variant="outline"
        className="h-11"
        aria-pressed={visible}
        aria-controls={props.id}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? "Hide" : "Show"}
      </Button>
    </div>
  );
};
