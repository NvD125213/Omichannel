"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { fetchUserAvatar } from "@/services/auth/profile";

/**
 * Đường dẫn ảnh đại diện để gắn vào <img>. Ảnh phải tải qua API có xác thực nên tải về dạng blob rồi tạo
 * object URL; `version` đổi mỗi lần thay ảnh nên ảnh cũ không bị giữ trong cache.
 */
export function useUserAvatarSrc(
  userId?: string | null,
  version?: string | null,
): string | undefined {
  const { data } = useQuery({
    queryKey: ["user-avatar", userId, version],
    queryFn: () => fetchUserAvatar(userId as string, version as string),
    enabled: !!userId && !!version,
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    retry: false,
  });
  const [src, setSrc] = useState<string | undefined>();
  useEffect(() => {
    if (!data) {
      setSrc(undefined);
      return;
    }
    const url = URL.createObjectURL(data);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [data]);
  return version ? src : undefined;
}
