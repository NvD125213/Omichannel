import apiClient from "@/lib/api-client";
import { LoginRequest, LoginResponse } from "@/lib/auth";

/**
 * Sign in API - Xử lý đăng nhập người dùng
 * withCredentials để trình duyệt nhận cookie refresh token từ backend.
 * @param credentials - Tên doanh nghiệp, tên đăng nhập và mật khẩu
 * @returns Promise<LoginResponse> - access_token, hoặc challenge_token nếu cần mã 2FA
 * @throws Error - Nếu đăng nhập thất bại
 */
export async function loginApi(
  credentials: LoginRequest,
): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>(
    "/auth/login",
    credentials,
    { withCredentials: true },
  );

  // Axios auto-throw for non-2xx, but we also check API status
  if (response.data.status_code !== 200) {
    throw new Error(response.data.message || "Đăng nhập thất bại");
  }

  return response.data;
}
