"use client";

import { useSearchParams } from "next/navigation";

import { FilterBar } from "@/components/filters/filter-bar";
import { FilterMenu } from "@/components/filters/filter-menu";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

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

interface AllUsersCardProps {
  users: UserRecord[];
  currentUserId: string;
}

export const AllUsersCard = ({ users, currentUserId }: AllUsersCardProps) => {
  const searchParams = useSearchParams();
  const role = searchParams.get("role");
  const status = searchParams.get("status");
  // Every user is already here, so the filters only pick from them.
  const shown = users.filter(
    (user) =>
      (role === null || user.role === role) &&
      (status === null || user.status === status)
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="all-users-title">All users</h2>
        </CardTitle>
      </CardHeader>
      <div className="px-5">
        <FilterBar clearParams={["role", "status"]}>
          <FilterMenu label="Role" param="role" options={ROLE_OPTIONS} />
          <FilterMenu label="Status" param="status" options={STATUS_OPTIONS} />
        </FilterBar>
      </div>
      <AllUsersTable
        users={shown}
        currentUserId={currentUserId}
        labelledBy="all-users-title"
      />
    </Card>
  );
};
