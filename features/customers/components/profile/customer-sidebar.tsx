"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  Combine,
  Mail,
  MessageSquare,
  Phone,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { CareCard } from "@/features/customer-care/components/care-card";
import { ZaloMessagesCard } from "@/features/zalo-zbs/components/zalo-messages-card";
import { MergeConfirmDialog } from "@/features/customers/components/customer-duplicates-dialog";
import { formatObjectFieldValue } from "@/features/customers/components/object-field-input";
import type { CustomerProfile } from "@/services/customer/crm-service";
import { channelLabel, CopyValue, formatStamp, timeAgo } from "./customer-kit";

function SideCard({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bg-card overflow-hidden rounded-xl border">
      <header className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          {Icon && <Icon className="text-muted-foreground size-4" />}
          {title}
        </h3>
        {action}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

function ContactCard({ profile }: { profile: CustomerProfile }) {
  const { tx: i18n } = useLocale();
  const { customer } = profile;
  const others = customer.merged_contacts.filter(
    (contact) => contact.phone || contact.email,
  );

  return (
    <SideCard title={i18n("Liên hệ")} icon={UserRound}>
      <div className="space-y-2.5 text-sm">
        {customer.phone ? (
          <CopyValue
            value={customer.phone}
            label={i18n("số điện thoại")}
            icon={<Phone className="text-muted-foreground size-4 shrink-0" />}
          />
        ) : (
          <p className="text-muted-foreground flex items-center gap-1.5">
            <Phone className="size-4" />
            {i18n("Chưa có số điện thoại")}
          </p>
        )}
        {customer.email ? (
          <CopyValue
            value={customer.email}
            label="email"
            icon={<Mail className="text-muted-foreground size-4 shrink-0" />}
          />
        ) : (
          <p className="text-muted-foreground flex items-center gap-1.5">
            <Mail className="size-4" />
            {i18n("Chưa có email")}
          </p>
        )}
      </div>
      {others.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t pt-3">
          <p className="text-muted-foreground text-xs">{i18n("Liên hệ khác (từ khách đã gộp)")}</p>
          {others.map((contact, index) => (
            <p key={index} className="text-sm break-words">
              {[contact.phone, contact.email].filter(Boolean).join(" · ")}
            </p>
          ))}
        </div>
      )}
    </SideCard>
  );
}

function CustomFieldsCard({ profile }: { profile: CustomerProfile }) {
  const { tx: i18n } = useLocale();
  const { customer, fields, sections } = profile;
  const groups = useMemo(
    () =>
      sections
        .map((section) => ({
          section,
          fields: fields.filter((field) => field.section_id === section.id),
        }))
        .filter((group) => group.fields.length > 0),
    [fields, sections],
  );

  if (groups.length === 0) return null;

  return (
    <SideCard title={i18n("Thông tin bổ sung")}>
      <div className="space-y-4">
        {groups.map(({ section, fields: sectionFields }) => (
          <div key={section.id} className="space-y-2">
            {groups.length > 1 && (
              <p className="text-xs font-medium">{i18n(section.title)}</p>
            )}
            <dl className="space-y-2">
              {sectionFields.map((field) => {
                const value = formatObjectFieldValue(
                  field,
                  customer.custom_fields[field.key],
                );
                return (
                  <div key={field.key}>
                    <dt className="text-muted-foreground text-xs">{i18n(field.label)}</dt>
                    <dd
                      className={
                        value ? "text-sm break-words" : "text-muted-foreground text-sm"
                      }
                    >
                      {value || "—"}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        ))}
      </div>
    </SideCard>
  );
}

function ChannelsCard({ profile }: { profile: CustomerProfile }) {
  const { tx: i18n } = useLocale();
  if (profile.channels.length === 0) return null;
  return (
    <SideCard title={i18n("Kênh đã liên hệ")} icon={MessageSquare}>
      <ul className="space-y-2">
        {profile.channels.map((item) => (
          <li
            key={item.channel}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span>{channelLabel(item.channel)}</span>
            <span className="text-muted-foreground text-xs tabular-nums">
              {item.conversations} {i18n("hội thoại")}
            </span>
          </li>
        ))}
      </ul>
    </SideCard>
  );
}

function HandledByCard({ profile }: { profile: CustomerProfile }) {
  const { tx: i18n } = useLocale();
  if (profile.handled_by.length === 0) return null;
  return (
    <SideCard title={i18n("Nhân viên đã làm việc")}>
      <ul className="space-y-2">
        {profile.handled_by.map((agent) => (
          <li
            key={agent.user_id}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span className="truncate">{agent.name}</span>
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              {agent.interactions} {i18n("lần")}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground mt-2 text-xs">
        {i18n("Tính theo ticket được giao và cuộc gọi.")}
      </p>
    </SideCard>
  );
}

function SystemCard({ profile }: { profile: CustomerProfile }) {
  const { tx: i18n } = useLocale();
  const { customer } = profile;
  const rows: [string, ReactNode][] = [
    ["Trạng thái", customer.is_active ? "Đang hoạt động" : "Ngừng hoạt động"],
    ["Ngày tạo", formatStamp(customer.created_at)],
    ["Người tạo", customer.created_by_name],
    [
      "Cập nhật",
      customer.updated_at
        ? `${formatStamp(customer.updated_at)} (${timeAgo(customer.updated_at)})`
        : null,
    ],
  ];
  return (
    <SideCard title={i18n("Thông tin hệ thống")}>
      <dl className="space-y-2 text-sm">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground shrink-0">{i18n(label)}</dt>
              <dd className="text-right break-words">{value}</dd>
            </div>
          ))}
      </dl>
    </SideCard>
  );
}

/** Khách khác trùng SĐT hoặc email; người có quyền gộp được mở bước xem trước ngay tại đây. */
export function DuplicatesNotice({ profile }: { profile: CustomerProfile }) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const [isMergeOpen, setIsMergeOpen] = useState(false);
  const { duplicates, customer } = profile;
  if (duplicates.length === 0 || customer.merged_into) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3">
      <div className="min-w-0 space-y-1 text-sm">
        <p className="font-medium text-amber-700 dark:text-amber-300">
          {i18n("Có")} {duplicates.length} {i18n("khách hàng khác trùng số điện thoại hoặc email")}
        </p>
        <p className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
          {duplicates.map((item) => (
            <Link
              key={item.id}
              href={`/customers/${item.id}`}
              className="hover:text-foreground underline-offset-2 hover:underline"
            >
              {item.name}
              {item.phone ? ` · ${item.phone}` : ""}
            </Link>
          ))}
        </p>
      </div>
      {hasPermission(PERMISSIONS.DELETE_CUSTOMER) && (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsMergeOpen(true)}
          >
            <Combine className="size-4" />
            {i18n("Gộp vào khách này")}
          </Button>
          {isMergeOpen && (
            <MergeConfirmDialog
              targetId={customer.id}
              sourceIds={duplicates.map((item) => item.id)}
              onClose={() => setIsMergeOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}

export function CustomerSidebar({ profile }: { profile: CustomerProfile }) {
  return (
    <div className="space-y-4">
      <ContactCard profile={profile} />
      <CareCard customerId={profile.customer.id} />
      <ZaloMessagesCard customerId={profile.customer.id} phone={profile.customer.phone} />
      <CustomFieldsCard profile={profile} />
      <ChannelsCard profile={profile} />
      <HandledByCard profile={profile} />
      <SystemCard profile={profile} />
    </div>
  );
}
