"use client";

import { useState } from "react";
import type { z } from "zod";

import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

import { roleFilterSchema } from "../schemas";
import { ASSIGNABLE_ROLES, ROLE_LABELS } from "../types";
import type { UserRecord } from "../types";
import { AllUsersTable } from "./all-users-table";

interface AllUsersCardProps {
  users: UserRecord[];
  currentUserId: string;
}

export const AllUsersCard = ({ users, currentUserId }: AllUsersCardProps) => {
  const [filter, setFilter] = useState<z.infer<typeof roleFilterSchema>>("all");
  const shown =
    filter === "all" ? users : users.filter((u) => u.role === filter);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="all-users-title">All users</h2>
        </CardTitle>
        <CardAction>
          <NativeSelect
            aria-label="Filter by role"
            size="sm"
            value={filter}
            onChange={(e) =>
              setFilter(roleFilterSchema.parse(e.currentTarget.value))
            }
          >
            <NativeSelectOption value="all">All roles</NativeSelectOption>
            {ASSIGNABLE_ROLES.map((r) => (
              <NativeSelectOption key={r} value={r}>
                {ROLE_LABELS[r]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </CardAction>
      </CardHeader>
      <AllUsersTable
        users={shown}
        currentUserId={currentUserId}
        labelledBy="all-users-title"
      />
    </Card>
  );
};
