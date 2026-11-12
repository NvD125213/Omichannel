"use client";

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

export function DashboardHeader() {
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

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandSearchOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  React.useEffect(() => {
    if (!mounted) return;

    const authParam = searchParams.get("auth");
    if (authParam === "success") {
      toast.success("Đăng nhập thành công", {
        description: "Chào mừng bạn trở lại.",
      });
      const url = new URL(window.location.href);
      url.searchParams.delete("auth");
      router.replace(url.pathname + url.search, { scroll: false });
    }
  }, [mounted, searchParams, router]);

  if (!mounted) {
    return (
      <header className="sticky bg-transparent top-0 z-50 flex h-16 shrink-0 items-center gap-2 border-b border-border/50 px-4 backdrop-blur-xl ml-2">
        {showSidebarTrigger ? (
          <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground transition-colors" />
        ) : null}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 ml-2 grid h-16 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] md:grid-cols-[1fr_minmax(0,42rem)_1fr] items-center gap-2 border-b border-border/50 bg-transparent px-4 backdrop-blur-xl">
      <div className="flex items-center">
        {showSidebarTrigger ? (
          <SidebarTrigger className="-ml-1 text-muted-foreground transition-colors hover:text-foreground" />
        ) : null}
      </div>

      <div className="w-full px-2">
        <SearchTrigger
          onClick={() => setCommandSearchOpen(true)}
          className="w-full"
        />
      </div>

      <div className="flex items-center justify-end gap-1">
        <SoftphoneHeaderButton />
        <ChatPresenceToggle />
        <NotificationCenter />
        <span className="hidden sm:inline-flex">
          <ToggleTheme />
        </span>

        <div className="mx-2 h-6 w-px bg-border" />
        <ProfileDropdown />
      </div>

      <CommandSearch
        open={commandSearchOpen}
        onOpenChange={setCommandSearchOpen}
      />
    </header>
  );
}
