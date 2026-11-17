import { LinkProps } from "next/link";

interface User {
  id: string;
  username: string;
  fullname: string;
  email: string;
  role?: string;
  level?: string;
  tenant_id?: string;
  graph_id?: string;
  graph_activated?: number;
  is_active?: number;
  permissions?: string[];
}

interface Team {
  name: string;
  logo: React.ElementType;
  plan: string;
}

interface BaseNavItem {
  title: string;
  badge?: string;
  badgeColor?:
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
  icon?: React.ElementType;
  permissions?: string[];
  /** Hệ thống của tenant (Super Admin bật/tắt); tắt thì ẩn mục này. */
  module?: string;
  /** Chỉ hiện khi `/user/current` có `is_platform_admin === true`. */
  requirePlatformAdmin?: boolean;
  /** Ẩn với platform admin vì mục này chỉ dành cho một doanh nghiệp */
  hideForPlatformAdmin?: boolean;
}

type NavLink = BaseNavItem & {
  url: LinkProps["href"];
  items?: never;
};

type NavCollapsible = BaseNavItem & {
  items: (BaseNavItem & { url: LinkProps["href"] })[];
  url?: never;
};

type NavItem = NavCollapsible | NavLink;

interface NavGroup {
  title: string;
  items: NavItem[];
  /** Ghim nhóm ở đáy thanh menu, không hiện tên nhóm. */
  footer?: boolean;
}

interface SidebarData {
  user?: User;
  teams: Team[];
  navGroups: NavGroup[];
}

interface ThemePreset {
  label?: string;
  styles: {
    light: Record<string, string>;
    dark: Record<string, string>;
  };
}

interface ColorTheme {
  name: string;
  value: string;
  preset: ThemePreset;
}

interface ImportedTheme {
  light: Record<string, string>;
  dark: Record<string, string>;
}

export type {
  ColorTheme,
  ImportedTheme,
  NavCollapsible,
  NavGroup,
  NavItem,
  NavLink,
  SidebarData,
  Team,
  ThemePreset,
  User,
};
