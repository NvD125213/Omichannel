"use client";

import { ActivityLog } from "@/features/platform/components/activity-log";
import { UxSummary } from "@/features/platform/components/ux-summary";

export default function AdminLogsPage() {
  return (
    <>
      <UxSummary />
      <ActivityLog />
    </>
  );
}
