import { z } from "zod";

export const tenantMetaSchema = z.object({
  chatbot_enabled: z.boolean(),
  default_responder: z.enum(["bot", "agent"]),
});

export const tenantSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional().nullable(),
  is_active: z.number(),
  meta: tenantMetaSchema.optional().nullable(),
  /** Một số endpoint trả `meta_data` thay vì `meta` */
  meta_data: tenantMetaSchema.optional().nullable(),
});

export const tenantDefaultValues = {
  id: "",
  name: "",
  description: "",
  is_active: 1,
  chatbot_enabled: true,
  default_responder: "bot" as const,
  create_admin: true,
  admin_username: "",
  admin_email: "",
  admin_password: "",
  admin_fullname: "",
};

export const tenantFormSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(1, "Tên doanh nghiệp không được để trống"),
    description: z.string().optional().or(z.literal("")),
    is_active: z.number().min(0).max(1),
    chatbot_enabled: z.boolean(),
    default_responder: z.enum(["bot", "agent"]),
    // Tài khoản quản trị đầu tiên, chỉ dùng khi tạo mới
    create_admin: z.boolean(),
    admin_username: z.string().optional().or(z.literal("")),
    admin_email: z.string().optional().or(z.literal("")),
    admin_password: z.string().optional().or(z.literal("")),
    admin_fullname: z.string().optional().or(z.literal("")),
  })
  .superRefine((value, ctx) => {
    if (!value.create_admin || value.id) return;
    const need = (key: keyof typeof value, message: string, ok: boolean) => {
      if (!ok) ctx.addIssue({ code: "custom", path: [key], message });
    };
    need(
      "admin_username",
      "Tên đăng nhập từ 3 ký tự",
      (value.admin_username ?? "").trim().length >= 3,
    );
    need(
      "admin_email",
      "Email không hợp lệ",
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((value.admin_email ?? "").trim()),
    );
    need(
      "admin_password",
      "Mật khẩu từ 6 ký tự",
      (value.admin_password ?? "").length >= 6,
    );
  });

export type Tenant = z.infer<typeof tenantSchema>;
export type TenantFormValues = z.infer<typeof tenantFormSchema>;
export type TenantMeta = z.infer<typeof tenantMetaSchema>;

/** Chuẩn hóa meta từ `meta` hoặc `meta_data` (API hay trả lệch field). */
export function getTenantMeta(
  tenant?:
    | Pick<Tenant, "meta" | "meta_data">
    | {
        meta?: Partial<TenantMeta> | null;
        meta_data?: Partial<TenantMeta> | null;
      }
    | null,
): TenantMeta {
  const raw = tenant?.meta ?? tenant?.meta_data ?? null;
  return {
    chatbot_enabled: Boolean(raw?.chatbot_enabled ?? true),
    default_responder: raw?.default_responder === "agent" ? "agent" : "bot",
  };
}
