import apiClient from "@/lib/api-client";

interface ProfileResponse {
  status_code: number;
  message: string;
  data: { fullname: string } | null;
}

export const authService = {
  updateProfile: async (fullname: string) => {
    const response = await apiClient.patch<ProfileResponse>("/auth/me", {
      fullname,
    });
    return response.data;
  },
};
