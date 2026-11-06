import {
  API_BASE_URL,
  clearLegacyRefreshToken,
  getLegacyRefreshToken,
  RefreshTokenResponse,
} from "@/lib/auth";
import axios from "axios";

/**
 * Lấy access token mới. Refresh token đi trong cookie HttpOnly nên cần withCredentials.
 * Phiên cũ còn refresh token ở cookie JS thì gửi qua header một lần để backend đặt cookie mới.
 *
 * Lưu ý: API có thể trả HTTP 200 nhưng body lỗi, ví dụ:
 * { status: "error", status_code: 401, message: "Token đã bị vô hiệu hóa", data: null }
 *
 * @throws Error - Nếu phiên không còn hợp lệ
 */
export async function refreshTokenApi(): Promise<RefreshTokenResponse> {
  const legacyToken = getLegacyRefreshToken();

  // Sử dụng axios trực tiếp để tránh circular dependency với api-client
  const response = await axios.get<RefreshTokenResponse>(
    `${API_BASE_URL}/auth/access_token`,
    {
      withCredentials: true,
      headers: {
        ...(legacyToken ? { Authorization: `Bearer ${legacyToken}` } : {}),
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    },
  );

  const data = response.data;
  const isBusinessError =
    data.status === "error" || data.status_code !== 200 || data.data == null;

  if (isBusinessError) {
    throw new Error("Phiên đăng nhập đã bị vô hiệu hóa!");
  }

  clearLegacyRefreshToken();
  return data;
}
