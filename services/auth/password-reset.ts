import apiClient from "@/lib/api-client";

interface ResetResponse {
  status: string;
  status_code: number;
  message: string;
  data: null;
}

/** Luôn nhận cùng một thông báo dù tài khoản có tồn tại hay không. */
export async function forgotPasswordApi(name_tenant: string, email: string) {
  const response = await apiClient.post<ResetResponse>(
    "/auth/forgot-password",
    {
      name_tenant,
      email,
    },
  );
  if (response.data.status_code !== 200) {
    throw new Error(response.data.message || "Không gửi được yêu cầu");
  }
  return response.data;
}

export async function resetPasswordApi(token: string, new_password: string) {
  const response = await apiClient.post<ResetResponse>("/auth/reset-password", {
    token,
    new_password,
  });
  if (response.data.status_code !== 200) {
    throw new Error(response.data.message || "Không đặt lại được mật khẩu");
  }
  return response.data;
}
