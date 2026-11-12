"use client";

import {
  Building2,
  CalendarClock,
  HeartHandshake,
  Star,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useCareCard,
  useCareCustomers,
  useCareGroups,
  useCareSettings,
  useUpdateCareCustomer,
} from "@/hooks/customer-care/use-customer-care";
import type {
  CareCard as CareCardData,
  CareCustomerUpdate,
} from "@/services/customer-care/service";
import {
  CareStateBadge,
  HealthBadge,
  HealthReasons,
  dayDistance,
  formatDay,
  fromDateInput,
  toDateInput,
} from "./care-kit";

const NONE = "__none";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground shrink-0 text-xs">{label}</span>
      <div className="min-w-0 text-right text-sm">{children}</div>
    </div>
  );
}

function stamp(iso: string | null, channel?: string | null) {
  if (!iso) return <span className="text-muted-foreground">Chưa có</span>;
  return (
    <span title={formatDay(iso)}>
      {dayDistance(iso)}
      {channel ? ` · ${channel}` : ""}
    </span>
  );
}

/** Hẹn ngày chăm sóc kế tiếp bằng tay; bỏ hẹn thì quay về tính theo quy tắc */
function NextCareEditor({
  card,
  save,
  pending,
}: {
  card: CareCardData;
  save: (payload: CareCustomerUpdate, done: string) => void;
  pending: boolean;
}) {
  const { unit } = card;
  const [value, setValue] = useState(toDateInput(unit.next_care_at));
  const changed = value !== toDateInput(unit.next_care_at);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Input
          type="date"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="h-8 text-xs"
          aria-label="Ngày chăm sóc kế tiếp"
        />
        <Button
          type="button"
          size="sm"
          className="h-8"
          disabled={!changed || !value || pending}
          onClick={() =>
            save({ next_care_at: fromDateInput(value) }, "Đã hẹn ngày chăm sóc")
          }
        >
          Hẹn
        </Button>
      </div>
      {unit.next_care_manual && (
        <button
          type="button"
          className="text-primary text-xs hover:underline disabled:opacity-50"
          disabled={pending}
          onClick={() =>
            save({ next_care_at: null }, "Đã quay về hạn theo quy tắc")
          }
        >
          Bỏ ngày tự hẹn, tính theo quy tắc
        </button>
      )}
    </div>
  );
}

function CompanyPicker({
  onPick,
  pending,
}: {
  onPick: (companyId: string) => void;
  pending: boolean;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const { data, isFetching } = useCareCustomers({
    kind: "company",
    search: term || undefined,
    page_size: 8,
  });
  const companies = data?.items ?? [];
  return (
    <div className="space-y-2">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setTerm(search.trim());
        }}
      >
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm công ty"
          className="h-8 text-xs"
        />
        <Button type="submit" size="sm" variant="outline" className="h-8">
          Tìm
        </Button>
      </form>
      {isFetching && companies.length === 0 ? (
        <Skeleton className="h-8 w-full" />
      ) : companies.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          Chưa có công ty nào khớp. Mở hồ sơ một khách rồi chọn “Chuyển thành
          công ty” để tạo.
        </p>
      ) : (
        <ul className="divide-y rounded-md border">
          {companies.map((company) => (
            <li
              key={company.id}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5"
            >
              <span className="truncate text-sm">{company.name}</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 shrink-0"
                disabled={pending}
                onClick={() => onPick(company.id)}
              >
                Chọn
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CareCard({ customerId }: { customerId: string }) {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const { data: card, isLoading, isError } = useCareCard(customerId);
  const { data: settings } = useCareSettings();
  const { data: groups = [] } = useCareGroups();
  const update = useUpdateCareCustomer();
  const [picking, setPicking] = useState(false);

  if (isLoading)
    return (
      <section className="bg-card space-y-3 rounded-xl border p-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-16 w-full" />
      </section>
    );
  if (isError || !card) return null;

  const { unit } = card;
  const b2b = settings?.customer_mode === "b2b";
  const roles = settings?.contact_roles ?? [];
  const roleLabel = (key: string | null) =>
    roles.find((role) => role.key === key)?.label ?? key ?? "";
  const channel = (key: string | null) =>
    key ? (settings?.channels[key] ?? key) : null;
  const isContactOfCompany = card.is_contact_of_company;
  const save = (payload: CareCustomerUpdate, done: string, id = customerId) =>
    update.mutate(
      { id, payload },
      {
        onSuccess: () => {
          toast.success(done);
          setPicking(false);
        },
      },
    );

  return (
    <section className="bg-card overflow-hidden rounded-xl border">
      <header className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <HeartHandshake className="text-muted-foreground size-4" />
          Chăm sóc
        </h3>
        <CareStateBadge state={unit.care_state} />
      </header>

      <div className="space-y-3 p-4">
        {isContactOfCompany && (
          <div className="bg-muted/50 rounded-md px-3 py-2 text-xs">
            Đầu mối của{" "}
            <Link
              href={`/customers/${unit.id}`}
              className="text-primary font-medium hover:underline"
            >
              {unit.name}
            </Link>
            . Nhóm phụ trách và hạn chăm sóc tính ở hồ sơ công ty.
          </div>
        )}

        {unit.health_status && unit.health_status !== "ok" && (
          <div className="rounded-md border px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium">Tình trạng khách</span>
              <HealthBadge level={unit.health_status} />
            </div>
            <HealthReasons reasons={unit.health_reasons} limit={4} />
          </div>
        )}

        <Row label="Nhóm phụ trách">
          {canEdit && !isContactOfCompany ? (
            <Select
              value={unit.owner_group_id ?? NONE}
              disabled={update.isPending}
              onValueChange={(value) =>
                save(
                  { owner_group_id: value === NONE ? null : value },
                  "Đã đổi nhóm phụ trách",
                )
              }
            >
              <SelectTrigger className="h-8 w-44 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Chưa có nhóm</SelectItem>
                {groups.map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            (unit.owner_group?.name ?? (
              <span className="text-muted-foreground">Chưa có nhóm</span>
            ))
          )}
        </Row>
        <Row label="Trao đổi gần nhất">
          {stamp(unit.last_contact_at, unit.last_channel_label)}
        </Row>
        <Row label="Khách chủ động gần nhất">
          {stamp(unit.last_inbound_at)}
        </Row>
        {isContactOfCompany && (
          <Row label="Riêng đầu mối này">
            {stamp(
              card.self.last_contact_at,
              channel(card.self.last_channel),
            )}
          </Row>
        )}

        <div className="space-y-1.5 border-t pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium">
              <CalendarClock className="text-muted-foreground size-3.5" />
              Hạn chăm sóc kế tiếp
            </span>
            <span className="text-sm">
              {unit.next_care_at ? (
                <span title={formatDay(unit.next_care_at)}>
                  {formatDay(unit.next_care_at)}
                </span>
              ) : (
                <span className="text-muted-foreground">Chưa có</span>
              )}
            </span>
          </div>
          <p className="text-muted-foreground text-xs">
            {card.interval_days
              ? `Quy tắc: liên hệ lại sau ${card.interval_days} ngày kể từ lần trao đổi gần nhất.`
              : "Doanh nghiệp chưa có quy tắc chăm sóc áp cho khách này."}
          </p>
          {canEdit && !isContactOfCompany && (
            <NextCareEditor
              key={unit.next_care_at ?? "none"}
              card={card}
              save={save}
              pending={update.isPending}
            />
          )}
          {unit.care_task && (
            <Link
              href={
                unit.care_task.assignee
                  ? "/tasks?view=open"
                  : "/tasks?view=group"
              }
              className="text-primary block text-xs hover:underline"
            >
              {unit.care_task.assignee
                ? `Việc chăm sóc đang do ${unit.care_task.assignee.name} xử lý`
                : "Việc chăm sóc đang chờ nhóm nhận"}
            </Link>
          )}
        </div>

        {b2b && (
          <div className="space-y-2.5 border-t pt-3">
            {unit.kind === "company" && !isContactOfCompany ? (
              <>
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <UsersRound className="text-muted-foreground size-3.5" />
                  Đầu mối ({card.contacts.length})
                </div>
                {card.contacts.length === 0 ? (
                  <p className="text-muted-foreground text-xs">
                    Chưa có đầu mối. Mở hồ sơ một người liên hệ rồi gắn vào
                    công ty này.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {card.contacts.map((contact) => (
                      <li key={contact.id} className="text-sm">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/customers/${contact.id}`}
                            className="truncate font-medium hover:underline"
                          >
                            {contact.name}
                          </Link>
                          {contact.is_primary_contact && (
                            <Star
                              className="size-3.5 shrink-0 fill-amber-400 text-amber-400"
                              aria-label="Đầu mối chính"
                            />
                          )}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {[
                            roleLabel(contact.contact_role),
                            contact.last_contact_at
                              ? `trao đổi ${dayDistance(contact.last_contact_at)}`
                              : "chưa từng trao đổi",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : isContactOfCompany ? (
              <>
                <Row label="Vai trò">
                  {canEdit ? (
                    <Select
                      value={card.self.contact_role ?? NONE}
                      disabled={update.isPending}
                      onValueChange={(value) =>
                        save(
                          { contact_role: value === NONE ? null : value },
                          "Đã đổi vai trò",
                        )
                      }
                    >
                      <SelectTrigger className="h-8 w-44 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Chưa chọn</SelectItem>
                        {roles.map((role) => (
                          <SelectItem key={role.key} value={role.key}>
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    roleLabel(card.self.contact_role) || "Chưa chọn"
                  )}
                </Row>
                <Row label="Đầu mối chính">
                  {card.self.is_primary_contact ? (
                    <Badge variant="secondary" className="gap-1 text-[11px]">
                      <Star className="size-3 fill-amber-400 text-amber-400" />
                      Đầu mối chính
                    </Badge>
                  ) : canEdit ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7"
                      disabled={update.isPending}
                      onClick={() =>
                        save(
                          { is_primary_contact: true },
                          "Đã đặt làm đầu mối chính",
                        )
                      }
                    >
                      Đặt làm đầu mối chính
                    </Button>
                  ) : (
                    "Không"
                  )}
                </Row>
                {canEdit && (
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground text-xs hover:underline disabled:opacity-50"
                    disabled={update.isPending}
                    onClick={() =>
                      save(
                        {
                          company_id: null,
                          contact_role: null,
                          is_primary_contact: false,
                        },
                        "Đã gỡ khỏi công ty",
                      )
                    }
                  >
                    Gỡ khỏi công ty
                  </button>
                )}
              </>
            ) : (
              canEdit && (
                <>
                  <div className="flex items-center gap-1.5 text-xs font-medium">
                    <Building2 className="text-muted-foreground size-3.5" />
                    Công ty
                  </div>
                  {picking ? (
                    <CompanyPicker
                      pending={update.isPending}
                      onPick={(companyId) =>
                        save({ company_id: companyId }, "Đã gắn vào công ty")
                      }
                    />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7"
                        onClick={() => setPicking(true)}
                      >
                        Gắn vào công ty
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7"
                        disabled={update.isPending}
                        onClick={() =>
                          save(
                            { kind: "company" },
                            "Hồ sơ này giờ là một công ty",
                          )
                        }
                      >
                        Chuyển thành công ty
                      </Button>
                    </div>
                  )}
                </>
              )
            )}
            {unit.kind === "company" &&
              !isContactOfCompany &&
              canEdit &&
              card.contacts.length === 0 && (
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground text-xs hover:underline disabled:opacity-50"
                  disabled={update.isPending}
                  onClick={() =>
                    save({ kind: "contact" }, "Hồ sơ này giờ là khách lẻ")
                  }
                >
                  Chuyển lại thành khách lẻ
                </button>
              )}
          </div>
        )}
      </div>
    </section>
  );
}
