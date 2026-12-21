"use client";

import { use } from "react";
import { WidgetAppearanceEditor } from "@/features/settings/channel/components/widget-appearance-editor";

export default function WidgetAppearancePage({
  params,
}: {
  params: Promise<{ inboxId: string }>;
}) {
  const { inboxId } = use(params);
  return <WidgetAppearanceEditor inboxId={inboxId} />;
}
