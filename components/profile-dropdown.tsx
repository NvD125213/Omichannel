"use client";

import { Keyboard, LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { ShortcutKeys } from "@/components/shortcuts/shortcut-keys";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";
import { useAuth } from "@/contexts/auth-context";
import { useLocale } from "@/contexts/locale-context";
import { useMe } from "@/hooks/user/use-me";
import { useShortcutStore } from "@/lib/shortcuts/store";

export function ProfileDropdown() {
  const { user: authUser, logout } = useAuth();
  const { t } = useLocale();
  const { data: me } = useMe();
  const setHelpOpen = useShortcutStore((state) => state.setHelpOpen);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success(t("Đã đăng xuất thành công"), {
        description: t("Bạn đã được đăng xuất khỏi tài khoản của mình."),
      });
    } catch {
      toast.error(t("Đăng xuất thất bại"), {
        description: t("Đã xảy ra lỗi khi đăng xuất."),
      });
    }
  };

  // Ưu tiên thông tin mới nhất từ API, chưa có thì dùng thông tin lúc đăng nhập
  const name = me?.fullname || me?.username || authUser?.fullname;
  const email = me?.email ?? authUser?.email;
  if (!name && !email) return null;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative size-9 rounded-full p-0" aria-label={t("Tài khoản của bạn")}>
          <UserAvatar userId={me?.id} version={me?.avatar_version} name={name} className="size-8" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex items-center gap-3">
            <UserAvatar userId={me?.id} version={me?.avatar_version} name={name} className="size-9" />
            <div className="min-w-0">
              <p className="truncate text-sm leading-tight font-medium">{name}</p>
              <p className="text-muted-foreground truncate text-xs leading-tight">
                {me?.job_title || email}
              </p>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/settings">
              <UserRound />
              {t("Hồ sơ của tôi")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/settings">
              <Settings />
              {t("Thiết lập")}
              <ShortcutKeys combo="g s" className="ml-auto" />
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setHelpOpen(true)}>
            <Keyboard />
            {t("Phím tắt")}
            <ShortcutKeys combo="shift+/" className="ml-auto" />
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} variant="destructive">
          <LogOut />
          {t("Đăng xuất")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
