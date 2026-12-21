"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NavCollapsible, NavItem, NavLink, type NavGroup } from "@/lib/types";
import { useLocale } from "@/contexts/locale-context";
import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { Badge } from "./ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "./ui/sidebar";

export function NavGroup({
  title,
  items,
  hideLabel = false,
}: NavGroup & { hideLabel?: boolean }) {
  const pathName = usePathname();
  const { t } = useLocale();
  const { state, isMobile } = useSidebar();
  // Ngăn kéo trên điện thoại luôn đủ rộng: mục có mục con mở tại chỗ, không dùng menu bật ra bên phải
  const isCollapsed = state === "collapsed" && !isMobile;

  return (
    <SidebarGroup className={cn("py-1.5", hideLabel && "py-2")}>
      {!hideLabel && (
        <SidebarGroupLabel className="min-w-0 truncate text-xs font-medium tracking-wide text-sidebar-foreground/70 uppercase">
          {t(title)}
        </SidebarGroupLabel>
      )}
      <SidebarMenu className="gap-1">
        {items.map((item) => {
          const key = `${item.title}-${item.url}`;

          if (!item.items)
            return <SidebarMenuLink key={key} item={item} href={pathName} />;

          if (isCollapsed)
            return (
              <SidebarMenuCollapsedDropdown
                key={key}
                item={item}
                href={pathName}
              />
            );

          return (
            <SidebarMenuCollapsible key={key} item={item} href={pathName} />
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}

type NavBadgeColor =
  | "violet"
  | "green"
  | "teal"
  | "red"
  | "blue"
  | "yellow"
  | "purple"
  | "orange"
  | "pink"
  | "indigo"
  | "default";

const NAV_BADGE_COLORS: Record<NavBadgeColor, string> = {
  violet: "bg-violet-500 text-white shadow-sm shadow-violet-500/25",
  green: "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30",
  teal: "bg-teal-500 text-white shadow-sm shadow-teal-500/25",
  red: "bg-red-500 text-white shadow-sm shadow-red-500/25",
  blue: "bg-blue-500 text-white shadow-sm shadow-blue-500/25",
  yellow: "bg-amber-500 text-white shadow-sm shadow-amber-500/25",
  purple: "bg-purple-500 text-white shadow-sm shadow-purple-500/25",
  orange: "bg-orange-500 text-white shadow-sm shadow-orange-500/25",
  pink: "bg-pink-500 text-white shadow-sm shadow-pink-500/25",
  indigo: "bg-indigo-500 text-white shadow-sm shadow-indigo-500/25",
  default: "bg-sidebar-foreground/80 text-sidebar",
};

const NavBadge = ({
  children,
  color = "violet",
}: {
  children: ReactNode;
  color?: NavBadgeColor;
}) => {
  const colorClasses = NAV_BADGE_COLORS[color] ?? NAV_BADGE_COLORS.violet;

  return (
    <Badge
      className={cn(
        "ml-auto min-w-5 rounded-full border-0 px-2 py-0.5 text-[10px] font-semibold tabular-nums",
        colorClasses,
      )}
    >
      {children}
    </Badge>
  );
};

const SidebarMenuLink = ({ item, href }: { item: NavLink; href: string }) => {
  const { tx: i18n } = useLocale();
  const { setOpenMobile } = useSidebar();
  const { t } = useLocale();
  const label = t(item.title);
  const isActive = checkIsActive(href, item);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        tooltip={i18n(label)}
        className={cn(
          "group/link relative transition-all duration-200",
          isActive && "bg-sidebar-primary/10 text-sidebar-primary",
        )}
      >
        <Link href={item.url} onClick={() => setOpenMobile(false)}>
          {/* Active indicator */}
          {isActive && (
            <div className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-primary" />
          )}
          {item.icon && (
            <item.icon
              className={cn(
                "transition-colors",
                isActive
                  ? "text-sidebar-primary"
                  : "text-sidebar-foreground/80 group-hover/link:text-sidebar-foreground",
              )}
            />
          )}
          <span className="min-w-0 truncate font-medium">{i18n(label)}</span>
          {item.badge && (
            <NavBadge color={item.badgeColor}>{item.badge}</NavBadge>
          )}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

const SidebarMenuCollapsible = ({
  item,
  href,
}: {
  item: NavCollapsible;
  href: string;
}) => {
  const { tx: i18n } = useLocale();
  const { setOpenMobile } = useSidebar();
  const { t } = useLocale();
  const label = t(item.title);
  const isActive = checkIsActive(href, item, true);

  return (
    <Collapsible asChild defaultOpen={isActive} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            tooltip={i18n(label)}
            className={cn(
              "group/link transition-all duration-200",
              isActive && "text-sidebar-primary",
            )}
          >
            {item.icon && (
              <item.icon
                className={cn(
                  "transition-colors",
                  isActive
                    ? "text-sidebar-primary"
                    : "text-sidebar-foreground/80 group-hover/link:text-sidebar-foreground",
                )}
              />
            )}
            <span className="min-w-0 truncate font-medium">{i18n(label)}</span>
            {item.badge && (
              <NavBadge color={item.badgeColor}>{item.badge}</NavBadge>
            )}
            <ChevronRight className="ml-auto size-4 shrink-0 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent className="CollapsibleContent">
          <SidebarMenuSub className="border-l-2 border-sidebar-primary/20 ml-3.5">
            {item.items.map((subItem) => {
              const isSubActive = checkIsActive(href, subItem);
              const subLabel = t(subItem.title);
              return (
                <SidebarMenuSubItem key={subItem.title}>
                  <SidebarMenuSubButton
                    asChild
                    isActive={isSubActive}
                    className={cn(
                      "transition-all duration-200",
                      isSubActive &&
                        "bg-sidebar-primary/10 text-sidebar-primary",
                    )}
                  >
                    <Link
                      href={subItem.url}
                      onClick={() => setOpenMobile(false)}
                    >
                      {subItem.icon && (
                        <subItem.icon className="size-4 text-white!" />
                      )}
                      <span className="min-w-0 truncate">{subLabel}</span>
                      {subItem.badge && (
                        <NavBadge color={subItem.badgeColor}>
                          {subItem.badge}
                        </NavBadge>
                      )}
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              );
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
};

const SidebarMenuCollapsedDropdown = ({
  item,
  href,
}: {
  item: NavCollapsible;
  href: string;
}) => {
  const { tx: i18n } = useLocale();
  const { t } = useLocale();
  const label = t(item.title);
  const isActive = checkIsActive(href, item, true);

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            tooltip={i18n(label)}
            className={cn(
              "transition-all duration-200",
              isActive && "bg-sidebar-primary/10 text-sidebar-primary",
            )}
          >
            {item.icon && (
              <item.icon
                className={cn(
                  isActive
                    ? "text-sidebar-primary"
                    : "text-sidebar-foreground/80",
                )}
              />
            )}
            <span className="min-w-0 truncate font-medium">{i18n(label)}</span>
            {item.badge && (
              <NavBadge color={item.badgeColor}>{item.badge}</NavBadge>
            )}
            <ChevronRight className="ml-auto size-4 shrink-0 text-sidebar-foreground/70 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="right"
          align="start"
          sideOffset={4}
          className="min-w-52 rounded-xl border-border/50 bg-background/95 backdrop-blur-xl shadow-xl"
        >
          <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            {i18n(label)}
            {item.badge && (
              <span className="bg-violet-500/10 text-violet-600 dark:text-violet-400 px-1.5 py-0.5 rounded-full text-[10px]">
                {item.badge}
              </span>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="bg-border/50" />
          {item.items.map((sub) => {
            const isSubActive = checkIsActive(href, sub);
            const subLabel = t(sub.title);
            return (
              <DropdownMenuItem
                key={`${sub.title}-${sub.url}`}
                asChild
                className="rounded-lg"
              >
                <Link
                  href={sub.url}
                  className={cn(
                    "flex items-center gap-2 px-2 py-2",
                    isSubActive &&
                      "bg-violet-500/10 text-violet-600 dark:text-violet-400",
                  )}
                >
                  {sub.icon && <sub.icon className="size-4" />}
                  <span className="max-w-52 min-w-0 text-wrap leading-snug">{subLabel}</span>
                  {sub.badge && (
                    <span className="ml-auto text-xs bg-violet-500/10 text-violet-600 dark:text-violet-400 px-1.5 py-0.5 rounded-full">
                      {sub.badge}
                    </span>
                  )}
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
};

function checkIsActive(href: string, item: NavItem, mainNav = false) {
  const path = href.split("?")[0];
  const url = typeof item.url === "string" ? item.url : "";
  return (
    href === item.url ||
    path === item.url ||
    // Trang con như /tickets/abc vẫn sáng mục cha. /settings là một mục riêng nên phải khớp đúng.
    (url.length > 1 && url !== "/settings" && path.startsWith(`${url}/`)) ||
    !!item?.items?.filter((i) => i.url === href).length ||
    (mainNav &&
      href.split("/")[1] !== "" &&
      href.split("/")[1] === item?.url?.toString().split("/")[1])
  );
}
