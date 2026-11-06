"use client";

import { StringParam, useQueryParam, withDefault } from "use-query-params";

import { ProtectedRoute } from "@/components/protected-route";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PERMISSIONS } from "@/constants/permission";
import { AgentLeadsPanel } from "@/features/customers/components/leads/agent-leads-panel";
import { LeadsCustomerFeature } from "@/features/customers/components/leads/leads-data-table";

const SOURCE_AGENT = "agent";
const SOURCE_PROVIDED = "provided";

function LeadPageContent() {
  const [source, setSource] = useQueryParam(
    "source",
    withDefault(StringParam, SOURCE_AGENT),
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <Tabs
        value={source}
        // Hai nguồn dùng tham số lọc khác nhau nên đổi tab thì bỏ các tham số cũ
        onValueChange={(value) => setSource(value, "push")}
      >
        <TabsList>
          <TabsTrigger value={SOURCE_AGENT}>Từ agent AI</TabsTrigger>
          <TabsTrigger value={SOURCE_PROVIDED}>Khách cung cấp</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="min-h-0 flex-1">
        {source === SOURCE_PROVIDED ? (
          <LeadsCustomerFeature />
        ) : (
          <AgentLeadsPanel />
        )}
      </div>
    </div>
  );
}

export default function LeadPage() {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_CUSTOMERS]}>
      <LeadPageContent />
    </ProtectedRoute>
  );
}
