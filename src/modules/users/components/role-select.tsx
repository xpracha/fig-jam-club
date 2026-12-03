"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

import { setUserRoleAction } from "../actions";
import { assignableRoleSchema } from "../schemas";
import { ASSIGNABLE_ROLES, ROLE_LABELS } from "../types";
import type { UserRecord } from "../types";

interface RoleSelectProps {
  user: Pick<UserRecord, "id" | "name" | "role">;
  disabled?: boolean;
}

export const RoleSelect = ({ user, disabled = false }: RoleSelectProps) => {
  const [role, setOptimisticRole] = useOptimistic(user.role);
  const [isPending, startTransition] = useTransition();

  const change = (value: string) => {
    const next = assignableRoleSchema.parse(value);
    startTransition(async () => {
      setOptimisticRole(next);
      const result = await setUserRoleAction({ userId: user.id, role: next });
      if (result.ok) {
        toast.success(`${user.name} is now ${ROLE_LABELS[next]}`);
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <NativeSelect
      aria-label={`Role of ${user.name}`}
      value={role}
      disabled={disabled || isPending}
      onChange={(e) => change(e.currentTarget.value)}
    >
      {ASSIGNABLE_ROLES.map((r) => (
        <NativeSelectOption key={r} value={r}>
          {ROLE_LABELS[r]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
};
