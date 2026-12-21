const STORAGE_KEY = "omni-view-tenant";

export interface ViewedTenant {
  id: string;
  name: string;
}

/** Lưu theo tab: các tab khác của admin vẫn ở tài khoản gốc. */
export function getViewedTenant(): ViewedTenant | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ViewedTenant) : null;
  } catch {
    return null;
  }
}

/** Tải lại trang để bỏ toàn bộ dữ liệu đang cache của tenant trước. */
export function enterTenantView(tenant: ViewedTenant) {
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(tenant));
  window.location.assign("/dashboard");
}

export function exitTenantView() {
  const tenant = getViewedTenant();
  window.sessionStorage.removeItem(STORAGE_KEY);
  window.location.assign(tenant ? `/admin/tenants/${tenant.id}` : "/admin");
}
