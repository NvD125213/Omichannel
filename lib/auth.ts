import Cookies from "js-cookie";

// API Configuration
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

// Cookie Configuration
// Cấu hình cookie với các options bảo mật
const COOKIE_OPTIONS: Cookies.CookieAttributes = {
  // Số ngày cookie tồn tại (7 ngày)
  expires: 7,
  // Chỉ gửi cookie qua HTTPS trên production
  secure: process.env.NODE_ENV === "production",
  // Chống CSRF attacks - "lax" cho phép cookie được gửi trong top-level navigation
  // Vẫn bảo mật nhưng tránh vấn đề race condition khi logout/redirect
  sameSite: "lax",
  // Cookie có thể truy cập từ tất cả paths
  path: "/",
};

// Types
export interface LoginRequest {
  username: string;
  password: string;
  name_tenant: string;
}

export interface LoginResponse {
  status: string;
  status_code: number;
  message: string;
  data: {
    access_token?: string;
    two_factor_required?: boolean;
    challenge_token?: string;
  };
}

export interface LogoutResponse {
  status: string;
  status_code: number;
  message: string;
  data: null;
}

export interface RefreshTokenResponse {
  status: string;
  status_code: number;
  message: string;
  data: {
    access_token: string;
  } | null;
}

export interface ApiError {
  status: string;
  status_code: number;
  message: string;
}

// Token Keys
const ACCESS_TOKEN_KEY = "access_token";
// Cookie cũ do JS ghi. Refresh token nay nằm trong cookie HttpOnly do backend đặt.
const LEGACY_REFRESH_TOKEN_KEY = "refresh_token";

/**
 * Lưu access token vào cookie. Refresh token do backend quản lý, JS không đọc được.
 */
export function setAccessToken(accessToken: string): void {
  if (typeof window !== "undefined") {
    Cookies.set(ACCESS_TOKEN_KEY, accessToken, COOKIE_OPTIONS);
  }
}

/**
 * Lấy access token từ cookies
 * @returns Access token hoặc null nếu không tồn tại
 */
export function getAccessToken(): string | null {
  if (typeof window !== "undefined") {
    return Cookies.get(ACCESS_TOKEN_KEY) || null;
  }
  return null;
}

/**
 * Refresh token cũ của phiên đăng nhập trước khi chuyển sang cookie HttpOnly.
 * Chỉ dùng để đổi một lần lấy cookie mới. Bỏ hàm này khi các phiên cũ đã hết hạn.
 */
export function getLegacyRefreshToken(): string | null {
  if (typeof window !== "undefined") {
    return Cookies.get(LEGACY_REFRESH_TOKEN_KEY) || null;
  }
  return null;
}

export function clearLegacyRefreshToken(): void {
  if (typeof window !== "undefined") {
    Cookies.remove(LEGACY_REFRESH_TOKEN_KEY, { path: "/" });
  }
}

/**
 * Xóa token phía client (dùng khi logout). Cookie HttpOnly do backend xóa ở route logout.
 */
export function clearTokens(): void {
  if (typeof window !== "undefined") {
    Cookies.remove(ACCESS_TOKEN_KEY, { path: "/" });
    clearLegacyRefreshToken();
  }
}

/**
 * Kiểm tra token đã hết hạn chưa
 * @param token - JWT token cần kiểm tra
 * @returns true nếu token đã hết hạn
 */
export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const exp = payload.exp * 1000; // Convert to milliseconds
    // Thêm buffer 30 giây để tránh race condition
    return Date.now() >= exp - 30000;
  } catch {
    return true;
  }
}

/**
 * Kiểm tra người dùng đã đăng nhập chưa
 * @returns true nếu có access token hợp lệ
 */
export function isAuthenticated(): boolean {
  const token = getAccessToken();
  if (!token) return false;
  return !isTokenExpired(token);
}
