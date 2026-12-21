"use client";

import {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  Sidebar as UISidebar,
  useSidebar,
} from "@/components/ui/sidebar";
import { adminSidebarData, isAdminPath } from "@/constants/admin-sidebar-data";
import { usePathname } from "next/navigation";
import {
  isSettingsPath,
  settingsSidebarData,
} from "@/constants/settings-sidebar-data";
import { sidebarData } from "@/constants/sidebar-data";
import { useAuth } from "@/contexts/auth-context";
import { useSidebarConfig } from "@/contexts/sidebar-context";
import {
  formatUnreadBadgeCount,
  useTotalUnread,
} from "@/features/chats/utils/chat-unread-store";
import type { NavGroup } from "@/lib/types";
import React, { useMemo } from "react";
import { NavGroup as NavGroupComponent } from "./nav-group";
import { TeamSwitcher } from "./team-switcher";
import { filterNavGroupsByPermissions } from "@/lib/filter-nav-items";

type AppSidebarProps = React.ComponentProps<typeof UISidebar> & {
  navGroups?: NavGroup[];
};

export default function AppSidebar({
  navGroups: navGroupsProp,
  ...props
}: AppSidebarProps) {
  const pathname = usePathname();
  const navGroups =
    navGroupsProp ??
    (isAdminPath(pathname ?? "")
      ? adminSidebarData.navGroups
      : isSettingsPath(pathname ?? "")
        ? settingsSidebarData.navGroups
        : sidebarData.navGroups);
  const { permissions, isPlatformAdmin, modules } = useAuth();
  const { config } = useSidebarConfig();
  const { isMobile } = useSidebar();
  const totalUnread = useTotalUnread();

  const filteredNavGroups = useMemo(() => {
    return filterNavGroupsByPermissions(
      navGroups,
      permissions,
      isPlatformAdmin,
      modules,
    );
  }, [navGroups, permissions, isPlatformAdmin, modules]);

  const navGroupsWithUnreadBadges = useMemo(() => {
    if (totalUnread <= 0) return filteredNavGroups;

    return filteredNavGroups.map((group) => ({
      ...group,
      items: group.items.map((item) => {
        if ("url" in item && item.url === "/chats") {
          return {
            ...item,
            badge: formatUnreadBadgeCount(totalUnread),
          };
        }

        if ("items" in item && item.items) {
          return {
            ...item,
            items: item.items.map((subItem) =>
              subItem.url === "/chats"
                ? {
                    ...subItem,
                    badge: formatUnreadBadgeCount(totalUnread),
                  }
                : subItem,
            ),
          };
        }

        return item;
      }),
    }));
  }, [filteredNavGroups, totalUnread]);

  const mainGroups = navGroupsWithUnreadBadges.filter((group) => !group.footer);
  const footerGroups = navGroupsWithUnreadBadges.filter((group) => group.footer);

  return (
    <UISidebar
      variant={config.variant}
      // "Luôn hiện" là cột cố định, không có ngăn kéo: trên điện thoại sẽ chiếm gần hết màn hình, nên dùng ngăn kéo
      collapsible={
        isMobile && config.collapsible === "none"
          ? "offcanvas"
          : config.collapsible
      }
      side={config.side}
      {...props}
    >
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        {mainGroups.map((nav) => (
          <NavGroupComponent key={nav.title} {...nav} />
        ))}
      </SidebarContent>
      {footerGroups.length > 0 && (
        <SidebarFooter className="border-t border-sidebar-foreground/15 p-0">
          {footerGroups.map((nav) => (
            <NavGroupComponent key={nav.title} {...nav} hideLabel />
          ))}
        </SidebarFooter>
      )}
      {/* <SidebarFooter>
        {user && (
          <NavUser
            user={{
              name: user.name,
              email: user.email,
              avatar: user.avatar || "",
            }}
          />
        )}
      </SidebarFooter> */}
      {/* <SidebarRail /> */}
    </UISidebar>
  );
}
