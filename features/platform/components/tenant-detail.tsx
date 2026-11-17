"use client";



import { tr, asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  TenantOffboardingCard,
  TenantPlanCard,
} from "./tenant-plan-card";
import { ArrowLeft, Eye, Pencil, Plug } from "lucide-react";
import Link from "next/link";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TenantFormDialog } from "@/features/tenants/components/tenant-form-modal";
import { AddTenantAdminDialog } from "./add-tenant-admin";
import {
  useConnectTenantWebhook,
  useEnterTenantView,
  usePlatformTenant,
  useUpdateTenantSettings,
  useUpdateTenantStatus,
} from "@/hooks/platform/use-platform";
import { useGetTenants } from "@/hooks/tenant/use-get-tenant";
import type { PlatformSwitch } from "@/services/platform/service";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{i18n(label)}</span>
      <span className="min-w-0 truncate text-right">{children}</span>
    </div>
  );
}

function formatDateTime(value: string | null) {
  return value ? new Date(value).toLocaleString("vi-VN") : tr("Chưa có");
}

function SwitchRow({
  id,
  item,
  disabled,
  onChange,
}: {
  id: string;
  item: PlatformSwitch;
  disabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <Label htmlFor={id}>{i18n(item.label)}</Label>
        <p className="text-muted-foreground text-xs">{i18n(item.description)}</p>
      </div>
      <Switch
        id={id}
        checked={item.enabled}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="rounded-lg border p-3">
      <p className="text-muted-foreground text-xs">{i18n(label)}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export function TenantDetail({ tenantId }: { tenantId: string }) {
  const { tx: i18n } = useLocale();
  const { data: tenant, isLoading } = usePlatformTenant(tenantId);
  const { data: editableTenant } = useGetTenants({ id: tenantId });
  const updateSettings = useUpdateTenantSettings(tenantId);
  const updateStatus = useUpdateTenantStatus(tenantId);
  const connectWebhook = useConnectTenantWebhook(tenantId);
  const enterView = useEnterTenantView();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSuspendOpen, setIsSuspendOpen] = useState(false);

  if (isLoading) return <Skeleton className="m-4 h-96" />;
  if (!tenant) {
    return (
      <p className="text-muted-foreground p-6 text-sm">
        {i18n("Không tìm thấy doanh nghiệp.")}
      </p>
    );
  }

  const isActive = tenant.is_active === 1;
  const { messaging } = tenant;

  return (
    <div className="space-y-6 px-4 py-4 lg:px-6">
      <Link
        href="/admin"
        className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
      >
        <ArrowLeft className="size-4" />
        {i18n("Tất cả doanh nghiệp")}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {tenant.name}
            </h1>
            <Badge variant={isActive ? "secondary" : "outline"}>
              {isActive ? i18n("Hoạt động") : i18n("Tạm ngưng")}
            </Badge>
          </div>
          {tenant.description && (
            <p className="text-muted-foreground text-sm">
              {tenant.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={enterView.isPending}
            onClick={() =>
              enterView.mutate({ id: tenant.id, name: tenant.name })
            }
          >
            <Eye className="size-4" />
            {i18n("Xem tenant này")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!editableTenant}
            onClick={() => setIsEditOpen(true)}
          >
            <Pencil className="size-4" />
            {i18n("Sửa thông tin")}
          </Button>
          {isActive ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsSuspendOpen(true)}
            >
              {i18n("Tạm ngưng")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={updateStatus.isPending}
              onClick={() => updateStatus.mutate(true)}
            >
              {i18n("Kích hoạt lại")}
            </Button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Metric label={i18n("Người dùng")} value={tenant.stats.users} />
        <Metric label={i18n("Khách hàng")} value={tenant.stats.customers} />
        <Metric label="Ticket" value={tenant.stats.tickets} />
        <Metric label={i18n("Ticket đang mở")} value={tenant.stats.open_tickets} />
        <Metric label={i18n("Cuộc gọi 30 ngày")} value={tenant.stats.calls_30d} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={i18n("Cấu hình vận hành")}>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="tenant-chatbot">Chatbot AI</Label>
            <Switch
              id="tenant-chatbot"
              checked={tenant.chatbot_enabled}
              disabled={updateSettings.isPending}
              onCheckedChange={(chatbot_enabled) =>
                updateSettings.mutate({ chatbot_enabled })
              }
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="tenant-rating">{i18n("Gửi đánh giá CSAT")}</Label>
            <Switch
              id="tenant-rating"
              checked={tenant.conversation_rating_enabled}
              disabled={updateSettings.isPending}
              onCheckedChange={(conversation_rating_enabled) =>
                updateSettings.mutate({ conversation_rating_enabled })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>{i18n("Trả lời mặc định")}</Label>
            <Select
              value={tenant.default_responder ?? undefined}
              disabled={updateSettings.isPending}
              onValueChange={(value) =>
                updateSettings.mutate({
                  default_responder: value as "bot" | "agent",
                })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={i18n("Chưa chọn")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bot">Bot AI</SelectItem>
                <SelectItem value="agent">{i18n("Nhân viên")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        <Card title={i18n("Kênh messaging")}>
          <Row label={i18n("Tài khoản")}>
            {messaging.account_id ? `#${messaging.account_id}` : i18n("Chưa có")}
          </Row>
          <Row label={i18n("Kết nối messaging")}>
            {messaging.reachable ? i18n("Bình thường") : i18n("Không kết nối được")}
          </Row>
          <Row label={i18n("Số inbox")}>{messaging.inbox_count ?? "—"}</Row>
          <Row label={i18n("Webhook về OmniHub")}>
            {messaging.webhook_connected ? i18n("Đã kết nối") : i18n("Chưa kết nối")}
          </Row>
          {messaging.account_id && !messaging.webhook_connected && (
            <div className="space-y-2">
              <p className="text-muted-foreground text-xs">
                {i18n("Chưa có webhook thì tenant không nhận tin mới theo thời gian thực và bot sẽ không trả lời.")}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={connectWebhook.isPending}
                onClick={() => connectWebhook.mutate(undefined)}
              >
                <Plug className="size-4" />
                {i18n("Kết nối webhook")}
              </Button>
            </div>
          )}
        </Card>

        <Card title={i18n("AI và tổng đài")}>
          <Row label="Graph">
            {tenant.graph_activated ? i18n("Đã kích hoạt") : i18n("Chưa kích hoạt")}
          </Row>
          <Row label="Agent KG">{tenant.kg_agents.length}</Row>
          <Row label="Bot messaging">{tenant.messaging_bot_count}</Row>
          <Row label={i18n("Tổng đài")}>
            {tenant.webcall_configured ? i18n("Đã cấu hình") : i18n("Chưa cấu hình")}
          </Row>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={i18n("Hệ thống được sử dụng")}>
          <p className="text-muted-foreground text-xs">
            {i18n("Tắt một hệ thống thì menu bị ẩn và API trả lỗi 403 cho người dùng của doanh nghiệp này. Dữ liệu vẫn được giữ nguyên.")}
          </p>
          {tenant.modules.map((item) => (
            <SwitchRow
              key={item.key}
              id={`module-${item.key}`}
              item={item}
              disabled={updateSettings.isPending}
              onChange={(enabled) =>
                updateSettings.mutate({ modules: { [item.key]: enabled } })
              }
            />
          ))}
        </Card>
        <div className="space-y-4">
          <Card title={i18n("Hành vi AI Bot")}>
            {tenant.bot_flags.map((item) => (
              <SwitchRow
                key={item.key}
                id={`bot-${item.key}`}
                item={item}
                disabled={updateSettings.isPending}
                onChange={(enabled) =>
                  updateSettings.mutate({ [item.key]: enabled })
                }
              />
            ))}
          </Card>
          <Card title={i18n("Hoạt động gần đây")}>
            <Row label={i18n("Ticket mới 30 ngày")}>{tenant.activity.tickets_30d}</Row>
            <Row label={i18n("Khách hàng mới 30 ngày")}>
              {tenant.activity.customers_30d}
            </Row>
            <Row label={i18n("Tổng cuộc gọi")}>{tenant.activity.calls_total}</Row>
            <Row label={i18n("Ticket gần nhất")}>
              {formatDateTime(tenant.activity.last_ticket_at)}
            </Row>
            <Row label={i18n("Cuộc gọi gần nhất")}>
              {formatDateTime(tenant.activity.last_call_at)}
            </Row>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TenantPlanCard tenant={tenant} />
        <TenantOffboardingCard tenant={tenant} />
      </div>

      <Card title={i18n("Người dùng ({length})", { length: asText(tenant.users.length) })}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">
            {tenant.users.length === 0
              ? i18n("Doanh nghiệp chưa có tài khoản nào. Tạo tài khoản quản trị đầu tiên để họ đăng nhập và tự thêm nhân viên.")
              : i18n("Thêm quản trị viên cho doanh nghiệp này. Nhân viên thường do quản trị viên của doanh nghiệp tự thêm.")}
          </p>
          <AddTenantAdminDialog tenantId={tenant.id} tenantName={tenant.name} />
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{i18n("Tài khoản")}</TableHead>
                <TableHead>{i18n("Họ tên")}</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>{i18n("Vai trò")}</TableHead>
                <TableHead>{i18n("Trạng thái")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenant.users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.username}</TableCell>
                  <TableCell>{user.fullname}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.role}</TableCell>
                  <TableCell>
                    {user.is_active === 1 ? i18n("Hoạt động") : i18n("Đã khóa")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {editableTenant && (
        <TenantFormDialog
          tenant={
            editableTenant as ComponentProps<typeof TenantFormDialog>["tenant"]
          }
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
        />
      )}

      <ConfirmDialog
        open={isSuspendOpen}
        onOpenChange={setIsSuspendOpen}
        title={i18n("Tạm ngưng doanh nghiệp")}
        description={
          <span>
            {i18n("Toàn bộ người dùng của")}{" "}
            <span className="font-semibold">{tenant.name}</span> {i18n("sẽ bị đăng xuất và không đăng nhập được cho tới khi kích hoạt lại.")}
          </span>
        }
        confirmText={i18n("Tạm ngưng")}
        cancelText={i18n("Hủy")}
        confirmVariant="destructive"
        onConfirm={() => {
          updateStatus.mutate(false);
          setIsSuspendOpen(false);
        }}
      />
    </div>
  );
}
