"use client";


import { useLocale } from "@/contexts/locale-context";
import { CommandSearch, SearchTrigger } from "@/components/command-search";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { ToggleTheme } from "@/components/theme-toggle";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { useSidebarConfig } from "@/contexts/sidebar-context";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { ChatPresenceToggle } from "@/components/chat-presence-toggle";
import { NotificationCenter } from "@/components/notification-center";
import { SoftphoneHeaderButton } from "@/components/softphone/softphone-header-button";
import { useShortcut } from "@/lib/shortcuts/use-shortcut";

export function DashboardHeader() {
  const { tx: i18n } = useLocale();
  const { config: sidebarConfig } = useSidebarConfig();
  const { isMobile } = useSidebar();
  // Thanh menu "luôn hiện" không thu gọn được nên không cần nút thu gọn (trên điện thoại vẫn dùng ngăn kéo)
  const showSidebarTrigger = isMobile || sidebarConfig.collapsible !== "none";
  const [commandSearchOpen, setCommandSearchOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  React.useEffect(() => {
    setMounted(true);
  }, []);

  useShortcut("search", () => setCommandSearchOpen((open) => !open));

  React.useEffect(() => {
    if (!mounted) return;

    const authParam = searchParams.get("auth");
    if (authParam === "success") {
      toast.success(i18n("Đăng nhập thành công"), {
        description: i18n("Chào mừng bạn trở lại."),
      });
      const url = new URL(window.location.href);
      url.searchParams.delete("auth");
      router.replace(url.pathname + url.search, { scroll: false });
    }
  }, [mounted, searchParams, router]);

  if (!mounted) {
    return (
      <header className="sticky top-0 z-50 flex h-16 shrink-0 items-center gap-2 border-b border-border/50 bg-transparent px-3 backdrop-blur-xl sm:px-4 md:ml-2">
        {showSidebarTrigger ? (
          <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground transition-colors" />
        ) : null}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 grid h-16 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 border-b border-border/50 bg-transparent px-3 backdrop-blur-xl sm:gap-2 sm:px-4 md:ml-2 md:grid-cols-[1fr_minmax(0,42rem)_1fr]">
      <div className="flex items-center">
        {showSidebarTrigger ? (
          <SidebarTrigger className="-ml-1 text-muted-foreground transition-colors hover:text-foreground" />
        ) : null}
      </div>

      {/* Điện thoại: nút tìm kiếm dạng biểu tượng, đứng sát cụm nút bên phải */}
      <div className="flex min-w-0 justify-end sm:px-2">
        <SearchTrigger onClick={() => setCommandSearchOpen(true)} />
      </div>

      <div className="flex items-center justify-end gap-1">
        <SoftphoneHeaderButton />
        <ChatPresenceToggle />
        <NotificationCenter />
        <span className="hidden sm:inline-flex">
          <ToggleTheme />
        </span>

        <div className="mx-2 hidden h-6 w-px bg-border sm:block" />
        <ProfileDropdown />
      </div>

      <CommandSearch
        open={commandSearchOpen}
        onOpenChange={setCommandSearchOpen}
      />
    </header>
  );
}
