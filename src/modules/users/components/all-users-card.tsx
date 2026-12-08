"use client";

import { useSearchParams } from "next/navigation";

import { FilterBar } from "@/components/filters/filter-bar";
import { FilterMenu } from "@/components/filters/filter-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { formatFullName } from "../format";
import { ACCOUNT_STATUSES, ROLES, ROLE_LABELS } from "../types";
import type { UserRecord } from "../types";
import { AllUsersTable } from "./all-users-table";

const ROLE_OPTIONS = ROLES.map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

const STATUS_LABELS = { PENDING: "Pending", APPROVED: "Approved" };
const STATUS_OPTIONS = ACCOUNT_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

const SORT_KEYS = {
  name: (user: UserRecord) => formatFullName(user),
  email: (user: UserRecord) => user.email,
  role: (user: UserRecord) => ROLE_LABELS[user.role],
  status: (user: UserRecord) => STATUS_LABELS[user.status],
};
const isSortKey = (value: string | null): value is keyof typeof SORT_KEYS =>
  value !== null && Object.hasOwn(SORT_KEYS, value);

interface AllUsersCardProps {
  users: UserRecord[];
  currentUserId: string;
}

export const AllUsersCard = ({ users, currentUserId }: AllUsersCardProps) => {
  const searchParams = useSearchParams();
  const role = searchParams.get("role");
  const status = searchParams.get("status");
  // Every user is already here, so the filters only pick from them.
  const sortParam = searchParams.get("sort");
  const sort = isSortKey(sortParam) ? sortParam : null;
  const dir = searchParams.get("dir") === "desc" ? "desc" : "asc";
  const shown = users.filter(
    (user) =>
      (role === null || user.role === role) &&
      (status === null || user.status === status)
  );
  if (sort) {
    const key = SORT_KEYS[sort];
    const order = dir === "asc" ? 1 : -1;
    shown.sort((a, b) => order * key(a).localeCompare(key(b)));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="all-users-title">All users</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <FilterBar clearParams={["role", "status"]}>
          <FilterMenu label="Role" param="role" options={ROLE_OPTIONS} />
          <FilterMenu label="Status" param="status" options={STATUS_OPTIONS} />
        </FilterBar>
      </CardContent>
      <AllUsersTable
        users={shown}
        currentUserId={currentUserId}
        labelledBy="all-users-title"
        sort={sort}
        dir={dir}
      />
    </Card>
  );
};
