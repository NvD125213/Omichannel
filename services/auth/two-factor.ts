import apiClient from "@/lib/api-client";

interface ApiResult<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export interface TwoFactorStatus {
  enabled: boolean;
  recovery_codes_left: number;
}

export interface TwoFactorSetup {
  secret: string;
  otpauth_uri: string;
}

function unwrap<T>(result: ApiResult<T>, fallback: string): ApiResult<T> {
  if (result.status_code !== 200) {
    throw new Error(result.message || fallback);
  }
  return result;
}

/** Hoàn tất đăng nhập bằng mã TOTP hoặc mã khôi phục. */
export async function twoFactorLoginApi(challengeToken: string, code: string) {
  const response = await apiClient.post<ApiResult<{ access_token: string }>>(
    "/auth/2fa/login",
    { challenge_token: challengeToken, code },
    { withCredentials: true },
  );
  return unwrap(response.data, "Mã xác thực không đúng");
}

export async function getTwoFactorStatusApi() {
  const response =
    await apiClient.get<ApiResult<TwoFactorStatus>>("/auth/2fa/status");
  return unwrap(response.data, "Không lấy được trạng thái xác thực hai lớp")
    .data;
}

export async function setupTwoFactorApi(password: string) {
  const response = await apiClient.post<ApiResult<TwoFactorSetup>>(
    "/auth/2fa/setup",
    { password },
  );
  return unwrap(response.data, "Không tạo được khóa xác thực").data;
}

export async function enableTwoFactorApi(code: string) {
  const response = await apiClient.post<
    ApiResult<{ recovery_codes: string[] }>
  >("/auth/2fa/enable", { code });
  return unwrap(response.data, "Mã xác thực không đúng").data;
}

export async function disableTwoFactorApi(password: string, code: string) {
  const response = await apiClient.post<ApiResult<null>>("/auth/2fa/disable", {
    password,
    code,
  });
  return unwrap(response.data, "Không tắt được xác thực hai lớp");
}
