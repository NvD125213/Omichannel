"use client";


import { useLocale } from "@/contexts/locale-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUserAvatarSrc } from "@/hooks/user/use-user-avatar";
import { cn } from "@/lib/utils";

export function initialsOf(name?: string | null): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "U";
  // Tên Việt: lấy chữ đầu của họ và của tên (Trần Minh An → TA)
  const letters = words.length === 1 ? words[0].slice(0, 2) : `${words[0][0]}${words[words.length - 1][0]}`;
  return letters.toUpperCase();
}

/** Ảnh đại diện người dùng; chưa có ảnh thì hiện chữ cái đầu. */
export function UserAvatar({
  userId,
  version,
  name,
  src,
  className,
  fallbackClassName,
}: {
  userId?: string | null;
  version?: string | null;
  name?: string | null;
  /** Ảnh xem trước (vd. ảnh vừa chọn, chưa tải lên) */
  src?: string;
  className?: string;
  fallbackClassName?: string;
}) {
  const { tx: i18n } = useLocale();
  const loaded = useUserAvatarSrc(userId, version);
  const image = src ?? loaded;
  return (
    <Avatar className={className}>
      {image ? <AvatarImage src={image} alt={name ?? i18n("Ảnh đại diện")} className="object-cover" /> : null}
      <AvatarFallback className={cn("font-medium", fallbackClassName)}>{initialsOf(name)}</AvatarFallback>
    </Avatar>
  );
}
