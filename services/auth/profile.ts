import apiClient from "@/lib/api-client";

/** Lỗi nghiệp vụ (4xx) đọc từ body; 401 vẫn đi qua luồng làm mới token của apiClient. */
const keepClientErrors = (status: number) => status < 500 && status !== 401;

export interface ApiResult<T> {
  status?: string;
  status_code: number;
  message: string;
  data: T;
}

export interface ProfileFields {
  fullname?: string;
  phone?: string;
  job_title?: string;
  bio?: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export const authService = {
  /** Chỉ trường được gửi mới được đổi; chuỗi rỗng xóa số điện thoại, chức danh, giới thiệu. */
  updateProfile: async (fields: ProfileFields) => {
    const response = await apiClient.patch<ApiResult<ProfileFields | null>>(
      "/auth/me",
      fields,
    );
    return response.data;
  },

  /** Thành công thì trả access token mới cho thiết bị này; các thiết bị khác bị đăng xuất. */
  changePassword: async (payload: ChangePasswordPayload) => {
    const response = await apiClient.post<
      ApiResult<{ access_token?: string; field?: string } | null>
    >("/auth/change-password", payload, { validateStatus: keepClientErrors });
    return response.data;
  },

  uploadAvatar: async (image: Blob) => {
    const form = new FormData();
    const extension =
      image.type === "image/webp"
        ? "webp"
        : image.type === "image/png"
          ? "png"
          : "jpg";
    form.append("file", image, `avatar.${extension}`);
    const response = await apiClient.put<
      ApiResult<{ avatar_version: string | null } | null>
    >("/auth/me/avatar", form);
    return response.data;
  },

  deleteAvatar: async () => {
    const response =
      await apiClient.delete<ApiResult<{ avatar_version: null } | null>>(
        "/auth/me/avatar",
      );
    return response.data;
  },
};

/** Ảnh đại diện của một người cùng doanh nghiệp; null khi chưa có ảnh. */
export async function fetchUserAvatar(
  userId: string,
  version: string,
): Promise<Blob | null> {
  const response = await apiClient.get<Blob>(`/user/${userId}/avatar`, {
    params: { v: version },
    responseType: "blob",
    validateStatus: keepClientErrors,
  });
  const blob = response.data;
  return response.status === 200 && blob?.type?.startsWith("image/")
    ? blob
    : null;
}
