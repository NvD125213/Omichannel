"use client";

import { useEffect, useState, type HTMLInputTypeAttribute } from "react";
import {
  useForm,
  useWatch,
  type Control,
  type FieldPath,
  type FieldValues,
  type RegisterOptions,
} from "react-hook-form";
import { Loader2, TriangleAlert } from "lucide-react";
import { useLocale } from "@/contexts/locale-context";
import { CopyField } from "@/components/copy-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { InboxUpdateEmailChannel } from "@/services/chatwoot/interface";
import { INPUT_CLASSNAME, SELECT_TRIGGER_CLASSNAME } from "./shared";

export type EmailSection = "imap" | "smtp";

export type SaveEmailChannelResult = {
  ok: boolean;
  /** Bản ghi inbox mới nhất trên máy chủ sau khi lưu (kể cả khi lưu báo lỗi). */
  record: Record<string, unknown> | null;
  /** Lý do lỗi từ máy chủ mail, nếu có. */
  detail: string;
  /** Máy chủ báo lỗi kết nối nhưng vẫn giữ giá trị vừa gửi. */
  savedDespiteError: boolean;
};

export type SaveEmailChannel = (
  section: EmailSection,
  channel: InboxUpdateEmailChannel,
) => Promise<SaveEmailChannelResult>;

export type InboxEmailConfigurationTabProps = {
  record: Record<string, unknown>;
  isBusy: boolean;
  savingSection: EmailSection | null;
  onSave: SaveEmailChannel;
};

type ImapFormValues = {
  enabled: boolean;
  address: string;
  port: string;
  login: string;
  password: string;
  enable_ssl: boolean;
};

type SmtpFormValues = {
  enabled: boolean;
  address: string;
  port: string;
  login: string;
  password: string;
  domain: string;
  encryption: "ssl" | "starttls";
  openssl_verify_mode: string;
  authentication: string;
};

const DEFAULT_IMAP_PORT = "993";
const DEFAULT_SMTP_PORT = "587";

const OPENSSL_VERIFY_MODES = [
  "none",
  "peer",
  "client_once",
  "fail_if_no_peer_cert",
] as const;

const SMTP_AUTH_METHODS = [
  "plain",
  "login",
  "cram-md5",
  "xoauth",
  "xoauth2",
  "ntlm",
  "gssapi",
] as const;

const readText = (value: unknown) =>
  value === undefined || value === null ? "" : String(value);

/** Máy chủ lưu cổng chưa cấu hình là 0. */
const readPort = (value: unknown, fallback: string) => {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 ? String(port) : fallback;
};

function toImapValues(record: Record<string, unknown>): ImapFormValues {
  return {
    enabled: record.imap_enabled === true,
    address: readText(record.imap_address),
    port: readPort(record.imap_port, DEFAULT_IMAP_PORT),
    login: readText(record.imap_login),
    password: readText(record.imap_password),
    enable_ssl: record.imap_enable_ssl !== false,
  };
}

function toSmtpValues(record: Record<string, unknown>): SmtpFormValues {
  return {
    enabled: record.smtp_enabled === true,
    address: readText(record.smtp_address),
    port: readPort(record.smtp_port, DEFAULT_SMTP_PORT),
    login: readText(record.smtp_login),
    password: readText(record.smtp_password),
    domain: readText(record.smtp_domain),
    encryption: record.smtp_enable_ssl_tls === true ? "ssl" : "starttls",
    openssl_verify_mode: readText(record.smtp_openssl_verify_mode) || "none",
    authentication: readText(record.smtp_authentication) || "login",
  };
}

function toImapPayload(values: ImapFormValues): InboxUpdateEmailChannel {
  // Gửi mail phụ thuộc IMAP nên tắt IMAP thì tắt luôn SMTP. Không gửi các ô đang ẩn
  // để giữ nguyên thông tin đã lưu cho lần bật lại.
  if (!values.enabled) return { imap_enabled: false, smtp_enabled: false };
  // Máy chủ thử đăng nhập ngay bằng các giá trị trong request nên phải gửi đủ bộ.
  return {
    imap_enabled: true,
    imap_address: values.address.trim(),
    imap_port: Number(values.port),
    imap_login: values.login.trim(),
    imap_password: values.password,
    imap_enable_ssl: values.enable_ssl,
  };
}

function toSmtpPayload(values: SmtpFormValues): InboxUpdateEmailChannel {
  if (!values.enabled) return { smtp_enabled: false };
  return {
    smtp_enabled: true,
    smtp_address: values.address.trim(),
    smtp_port: Number(values.port),
    smtp_login: values.login.trim(),
    smtp_password: values.password,
    smtp_domain: values.domain.trim(),
    smtp_enable_ssl_tls: values.encryption === "ssl",
    smtp_enable_starttls_auto: values.encryption === "starttls",
    smtp_openssl_verify_mode: values.openssl_verify_mode,
    smtp_authentication: values.authentication,
  };
}

const requiredRule = (message: string) => ({
  validate: (value: unknown) => readText(value).trim() !== "" || message,
});

const portRule = {
  validate: (value: unknown) => {
    const raw = readText(value).trim();
    const port = Number(raw);
    return (
      (/^\d+$/.test(raw) && port >= 1 && port <= 65535) ||
      "Cổng phải là số từ 1 đến 65535"
    );
  },
};

function SectionRow({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-6">
      <h3 className="text-sm font-medium">{title}</h3>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

function TextField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  type = "text",
  inputMode,
  disabled,
  rules,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder?: string;
  type?: HTMLInputTypeAttribute;
  inputMode?: "numeric";
  disabled: boolean;
  rules: Pick<RegisterOptions<T, FieldPath<T>>, "validate">;
}) {
  return (
    <FormField
      control={control}
      name={name}
      rules={rules}
      render={({ field }) => (
        <FormItem className="gap-1.5">
          <FormLabel className="text-xs">{label}</FormLabel>
          <FormControl>
            <Input
              {...field}
              type={type}
              inputMode={inputMode}
              disabled={disabled}
              className={INPUT_CLASSNAME}
              placeholder={placeholder}
              // Tránh trình duyệt điền tài khoản đăng nhập OmniHub vào đây
              autoComplete={type === "password" ? "new-password" : "off"}
              translate="no"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function CheckboxField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  description?: string;
  disabled: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="gap-1.5">
          <div className="flex items-center gap-2">
            <FormControl>
              <Checkbox
                checked={field.value === true}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                disabled={disabled}
              />
            </FormControl>
            <FormLabel className="text-sm font-medium">{label}</FormLabel>
          </div>
          {description ? <FormDescription>{description}</FormDescription> : null}
        </FormItem>
      )}
    />
  );
}

function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  options,
  disabled,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  options: readonly { value: string; label: string }[];
  disabled: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="gap-1.5">
          <FormLabel className="text-xs">{label}</FormLabel>
          <Select
            value={field.value}
            onValueChange={field.onChange}
            disabled={disabled}
          >
            <FormControl>
              <SelectTrigger className={SELECT_TRIGGER_CLASSNAME}>
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  <span translate="no">{option.label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function SaveErrorAlert({ result }: { result: SaveEmailChannelResult | null }) {
  const { tx: i18n } = useLocale();
  if (!result || result.ok) return null;
  return (
    <Alert variant="destructive">
      <TriangleAlert />
      <AlertDescription>
        <p className="break-words">
          {result.detail ||
            i18n("Không lưu được cấu hình. Vui lòng kiểm tra lại thông tin.")}
        </p>
        {result.savedDespiteError ? (
          <p>
            {i18n("Thông tin vừa nhập vẫn được lưu dù kết nối thất bại. Hãy sửa lại rồi cập nhật lần nữa, hoặc tắt cấu hình này.")}
          </p>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

function SubmitButton({
  label,
  saving,
  disabled,
}: {
  label: string;
  saving: boolean;
  disabled: boolean;
}) {
  const { tx: i18n } = useLocale();
  return (
    <Button type="submit" disabled={disabled}>
      {saving ? (
        <>
          <Loader2 className="size-4 animate-spin" />
          {i18n("Đang kiểm tra và lưu...")}
        </>
      ) : (
        label
      )}
    </Button>
  );
}

type SectionProps = {
  record: Record<string, unknown>;
  isBusy: boolean;
  saving: boolean;
  onSave: SaveEmailChannel;
};

function ImapSection({ record, isBusy, saving, onSave }: SectionProps) {
  const { tx: i18n } = useLocale();
  const [result, setResult] = useState<SaveEmailChannelResult | null>(null);
  const form = useForm<ImapFormValues>({ defaultValues: toImapValues(record) });
  const { isDirty } = form.formState;
  const enabled = useWatch({ control: form.control, name: "enabled" });

  // Dữ liệu máy chủ đổi: nạp lại, trừ khi người dùng đang sửa dở
  useEffect(() => {
    if (!isDirty) form.reset(toImapValues(record));
  }, [record]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = form.handleSubmit(async (values) => {
    setResult(null);
    const next = await onSave("imap", toImapPayload(values));
    setResult(next);
    if (next.ok) form.reset(next.record ? toImapValues(next.record) : values);
  });

  return (
    <SectionRow title="IMAP">
      <Form {...form}>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <CheckboxField
            control={form.control}
            name="enabled"
            label={i18n("Bật cấu hình IMAP cho kênh này")}
            description={i18n("Bật IMAP để nhận email vào hệ thống.")}
            disabled={isBusy}
          />

          {enabled ? (
            <>
              <TextField
                control={form.control}
                name="address"
                label={i18n("Địa chỉ máy chủ")}
                placeholder="imap.gmail.com"
                disabled={isBusy}
                rules={requiredRule("Vui lòng nhập địa chỉ máy chủ")}
              />
              <TextField
                control={form.control}
                name="port"
                label={i18n("Cổng")}
                placeholder={DEFAULT_IMAP_PORT}
                inputMode="numeric"
                disabled={isBusy}
                rules={portRule}
              />
              <TextField
                control={form.control}
                name="login"
                label={i18n("Tài khoản đăng nhập")}
                placeholder="support@example.com"
                disabled={isBusy}
                rules={requiredRule("Vui lòng nhập tài khoản đăng nhập")}
              />
              <TextField
                control={form.control}
                name="password"
                label={i18n("Mật khẩu")}
                type="password"
                disabled={isBusy}
                rules={requiredRule("Vui lòng nhập mật khẩu")}
              />
              <CheckboxField
                control={form.control}
                name="enable_ssl"
                label={i18n("Bật SSL")}
                disabled={isBusy}
              />
            </>
          ) : null}

          <SaveErrorAlert result={result} />

          <div className="space-y-1.5">
            <SubmitButton
              label={i18n("Cập nhật cấu hình IMAP")}
              saving={saving}
              disabled={isBusy}
            />
            <p className="text-xs text-muted-foreground">
              {i18n("Để bật SMTP, vui lòng cấu hình IMAP trước.")}
            </p>
          </div>
        </form>
      </Form>
    </SectionRow>
  );
}

function SmtpSection({ record, isBusy, saving, onSave }: SectionProps) {
  const { tx: i18n } = useLocale();
  const [result, setResult] = useState<SaveEmailChannelResult | null>(null);
  const form = useForm<SmtpFormValues>({ defaultValues: toSmtpValues(record) });
  const { isDirty } = form.formState;
  const enabled = useWatch({ control: form.control, name: "enabled" });

  useEffect(() => {
    if (!isDirty) form.reset(toSmtpValues(record));
  }, [record]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = form.handleSubmit(async (values) => {
    setResult(null);
    const next = await onSave("smtp", toSmtpPayload(values));
    setResult(next);
    if (next.ok) form.reset(next.record ? toSmtpValues(next.record) : values);
  });

  return (
    <SectionRow title="SMTP">
      <Form {...form}>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <CheckboxField
            control={form.control}
            name="enabled"
            label={i18n("Bật cấu hình SMTP cho kênh này")}
            description={i18n("Bật SMTP để gửi email từ hệ thống.")}
            disabled={isBusy}
          />

          {enabled ? (
            <>
              <TextField
                control={form.control}
                name="address"
                label={i18n("Địa chỉ máy chủ")}
                placeholder="smtp.gmail.com"
                disabled={isBusy}
                rules={requiredRule("Vui lòng nhập địa chỉ máy chủ")}
              />
              <TextField
                control={form.control}
                name="port"
                label={i18n("Cổng")}
                placeholder={DEFAULT_SMTP_PORT}
                inputMode="numeric"
                disabled={isBusy}
                rules={portRule}
              />
              <TextField
                control={form.control}
                name="login"
                label={i18n("Tài khoản đăng nhập")}
                placeholder="support@example.com"
                disabled={isBusy}
                rules={requiredRule("Vui lòng nhập tài khoản đăng nhập")}
              />
              <TextField
                control={form.control}
                name="password"
                label={i18n("Mật khẩu")}
                type="password"
                disabled={isBusy}
                rules={requiredRule("Vui lòng nhập mật khẩu")}
              />
              <TextField
                control={form.control}
                name="domain"
                label={i18n("Tên miền gửi")}
                placeholder="example.com"
                disabled={isBusy}
                rules={requiredRule("Vui lòng nhập tên miền gửi")}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <SelectField
                  control={form.control}
                  name="encryption"
                  label={i18n("Mã hóa kết nối")}
                  options={[
                    { value: "ssl", label: "SSL/TLS" },
                    { value: "starttls", label: "STARTTLS" },
                  ]}
                  disabled={isBusy}
                />
                <SelectField
                  control={form.control}
                  name="openssl_verify_mode"
                  label={i18n("Kiểm tra chứng chỉ SSL")}
                  options={OPENSSL_VERIFY_MODES.map((value) => ({
                    value,
                    label: value,
                  }))}
                  disabled={isBusy}
                />
                <SelectField
                  control={form.control}
                  name="authentication"
                  label={i18n("Phương thức xác thực")}
                  options={SMTP_AUTH_METHODS.map((value) => ({
                    value,
                    label: value,
                  }))}
                  disabled={isBusy}
                />
              </div>
            </>
          ) : null}

          <SaveErrorAlert result={result} />

          <SubmitButton
            label={i18n("Cập nhật cấu hình SMTP")}
            saving={saving}
            disabled={isBusy}
          />
        </form>
      </Form>
    </SectionRow>
  );
}

/** Tab Cấu hình của kênh Email: địa chỉ chuyển tiếp, nhận (IMAP) và gửi (SMTP). */
export function InboxEmailConfigurationTab({
  record,
  isBusy,
  savingSection,
  onSave,
}: InboxEmailConfigurationTabProps) {
  const { tx: i18n } = useLocale();
  const forwardAddress = readText(record.forward_to_email).trim();
  // Máy chủ chỉ trả các trường IMAP/SMTP cho quản trị viên của kênh
  const canManage = "imap_enabled" in record;

  return (
    <Card className="w-full gap-0 border-border/70 bg-card py-0 shadow-none">
      <CardContent className="space-y-6 p-4 sm:p-5">
        <SectionRow title={i18n("Chuyển tiếp email")}>
          {record.forwarding_enabled === true && forwardAddress ? (
            <CopyField
              label="Chuyển tiếp email của bạn tới địa chỉ này"
              value={forwardAddress}
            />
          ) : (
            <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
              {i18n("Hệ thống chưa bật chuyển tiếp email vào kênh. Vui lòng liên hệ quản trị viên để bật tính năng này.")}
            </p>
          )}
        </SectionRow>

        <div className="border-t border-border/70" />

        {canManage ? (
          <>
            <ImapSection
              record={record}
              isBusy={isBusy}
              saving={savingSection === "imap"}
              onSave={onSave}
            />
            {record.imap_enabled === true ? (
              <>
                <div className="border-t border-border/70" />
                <SmtpSection
                  record={record}
                  isBusy={isBusy}
                  saving={savingSection === "smtp"}
                  onSave={onSave}
                />
              </>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {i18n("Chỉ quản trị viên mới xem và sửa được cấu hình IMAP, SMTP.")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
