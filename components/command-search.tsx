"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CircleHelp,
  FileText,
  History,
  MessageSquareText,
  MessagesSquare,
  Phone,
  Search,
  Ticket,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";

import {
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { settingsSidebarData } from "@/constants/settings-sidebar-data";
import { sidebarData } from "@/constants/sidebar-data";
import { adminSidebarData, isAdminPath } from "@/constants/admin-sidebar-data";
import { chatbotSidebarData } from "@/constants/chatbot-sidebar-data";
import { isChatbotPath } from "@/constants/chatbot-routes";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { useLocale } from "@/contexts/locale-context";
import { filterNavGroupsByPermissions } from "@/lib/filter-nav-items";
import { flattenNavGroupsForSearch } from "@/lib/flatten-nav-for-search";
import { globalSearch } from "@/services/search/service";
import { ShortcutKeys } from "@/components/shortcuts/shortcut-keys";

const DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;
const RECENT_KEY = "omichannel:search:recent";
const RECENT_LIMIT = 5;

const GROUP_ICONS: Record<string, LucideIcon> = {
  customers: Users,
  tickets: Ticket,
  conversations: MessagesSquare,
  messages: MessageSquareText,
  calls: Phone,
  users: UserRound,
  faqs: CircleHelp,
  documents: FileText,
};

function fold(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function readRecent(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(saved) ? (saved as string[]) : [];
  } catch {
    return [];
  }
}

function saveRecent(query: string) {
  try {
    const next = [query, ...readRecent().filter((item) => item !== query)];
    localStorage.setItem(
      RECENT_KEY,
      JSON.stringify(next.slice(0, RECENT_LIMIT)),
    );
  } catch {
    // Trình duyệt chặn lưu trữ thì chỉ mất lịch sử tìm kiếm
  }
}

function Highlight({ text, query }: { text: string; query: string }) {
  const start = fold(text).indexOf(fold(query));
  if (!query || start < 0) return <>{text}</>;
  const end = start + query.length;
  return (
    <>
      {text.slice(0, start)}
      <mark className="bg-primary/20 text-foreground rounded-sm">
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

interface CommandSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandSearch({ open, onOpenChange }: CommandSearchProps) {
  const { permissions, isPlatformAdmin, modules } = useAuth();
  const { t } = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const isChatbot = isChatbotPath(pathname ?? "");
  const [query, setQuery] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [recent, setRecent] = React.useState<string[]>([]);

  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  React.useEffect(() => {
    if (open) {
      setRecent(readRecent());
    } else {
      setQuery("");
      setDebounced("");
    }
  }, [open]);

  const canSearch = debounced.length >= MIN_QUERY_LENGTH;
  const { data, isFetching } = useQuery({
    queryKey: ["global-search", debounced],
    queryFn: ({ signal }) => globalSearch(debounced, signal),
    enabled: open && canSearch,
    staleTime: 30 * 1000,
    placeholderData: (previous) => previous,
  });

  const pages = React.useMemo(() => {
    const navGroups = isChatbot
      ? chatbotSidebarData.navGroups
      : isAdminPath(pathname ?? "")
        ? adminSidebarData.navGroups
        : [...sidebarData.navGroups, ...settingsSidebarData.navGroups.slice(1)];
    return flattenNavGroupsForSearch(
      filterNavGroupsByPermissions(
        navGroups,
        permissions,
        isPlatformAdmin,
        modules,
      ),
    );
  }, [isChatbot, pathname, permissions, isPlatformAdmin, modules]);

  const needle = fold(query.trim());
  const matchedPages = needle
    ? pages.filter(
        (page) => fold(page.title).includes(needle) || fold(t(page.title)).includes(needle),
      )
    : pages.slice(0, 6);
  const groups = canSearch ? (data?.groups ?? []) : [];
  const hasResults = groups.length > 0 || matchedPages.length > 0;
  const isWaiting = query.trim().length >= MIN_QUERY_LENGTH && isFetching;

  const go = (href: string) => {
    if (query.trim().length >= MIN_QUERY_LENGTH) saveRecent(query.trim());
    onOpenChange(false);
    router.push(href);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      shouldFilter={false}
      title={t("Tìm kiếm")}
      description={t("Tìm khách hàng, ticket, hội thoại, tin nhắn, cuộc gọi và hơn thế nữa")}
      className="sm:max-w-2xl"
    >
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder={t("Tìm khách hàng, ticket, hội thoại, số điện thoại...")}
      />
      {isWaiting && <div className="ai-shimmer-block h-0.5 w-full" />}
      <CommandList className="max-h-[60vh]">
        {!hasResults && !isWaiting && (
          <p className="text-muted-foreground px-4 py-8 text-center text-sm text-pretty break-words">
            {t("Không tìm thấy kết quả cho")} “{query.trim()}”.
          </p>
        )}

        {!query && recent.length > 0 && (
          <CommandGroup heading={t("Tìm gần đây")}>
            {recent.map((item) => (
              <CommandItem
                key={item}
                value={`recent-${item}`}
                onSelect={() => setQuery(item)}
              >
                <History className="text-muted-foreground mr-2 size-4" />
                {item}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {groups.map((group) => {
          const Icon = GROUP_ICONS[group.type] ?? Search;
          return (
            <CommandGroup key={group.type} heading={t(group.label)}>
              {group.items.map((item) => (
                <CommandItem
                  key={`${group.type}-${item.id}`}
                  value={`${group.type}-${item.id}`}
                  onSelect={() => go(item.href)}
                >
                  <Icon className="text-muted-foreground mr-2 size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">
                    <Highlight text={item.title} query={query.trim()} />
                  </span>
                  {item.subtitle && (
                    <span className="text-muted-foreground max-w-[45%] shrink-0 truncate text-xs">
                      <Highlight text={item.subtitle} query={query.trim()} />
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}

        {matchedPages.length > 0 && (
          <CommandGroup heading={t("Trang")}>
            {matchedPages.map((page) => {
              const Icon = page.icon;
              return (
                <CommandItem
                  key={page.url}
                  value={`page-${page.url}`}
                  onSelect={() => go(page.url)}
                >
                  <Icon className="text-muted-foreground mr-2 size-4 shrink-0" />
                  <span className="min-w-0 flex-1 leading-snug break-words">{t(page.title)}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}
      </CommandList>
      <div className="text-muted-foreground flex items-center justify-between border-t px-3 py-2 text-xs">
        <span className="min-w-0 leading-snug break-words">{t("↑↓ chọn · Enter mở · Esc đóng")}</span>
        {canSearch && data && <span>{data.took_ms} ms</span>}
      </div>
    </CommandDialog>
  );
}

export function SearchTrigger({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  const { t } = useLocale();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t("Tìm kiếm")}
      // Điện thoại: chỉ còn nút kính lúp để không chèn lên các nút bên phải. Từ sm trở lên là ô tìm kiếm đầy đủ.
      className={cn(
        "relative inline-flex size-9 shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground sm:w-full sm:min-w-0 sm:justify-start sm:border sm:border-input sm:px-3 sm:shadow-sm",
        className,
      )}
    >
      <Search className="size-4 shrink-0" />
      <span className="hidden truncate sm:inline">{t("Tìm mọi thứ...")}</span>
      <ShortcutKeys combo="mod+k" className="ml-auto hidden shrink-0 lg:inline-flex" />
    </button>
  );
}
