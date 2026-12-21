"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AgentDataPaginationProps {
  pagination: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
  currentPage?: number;
  currentPageSize?: number;
  onPageChange?: (page: number | null | undefined) => void;
  onPageSizeChange?: (pageSize: number | null | undefined) => void;
}

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50];

const controlClass =
  "h-8 cursor-pointer rounded-lg border-primary/15 bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-primary dark:border-sidebar-border/40 dark:bg-transparent dark:hover:bg-primary/15 dark:hover:text-primary";

const iconControlClass =
  "size-8 cursor-pointer rounded-lg border-primary/15 bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-primary disabled:opacity-40 dark:border-sidebar-border/40 dark:bg-transparent dark:hover:bg-primary/15 dark:hover:text-primary";

const paginationSummaryClass =
  "inline-flex items-center gap-2 rounded-lg border border-primary/12 bg-accent/40 px-3 py-1.5 text-sm text-muted-foreground dark:border-sidebar-border/40 dark:bg-transparent";

const paginationCountClass =
  "inline-flex mx-0.5 h-5 min-w-5 items-center justify-center rounded-md bg-primary px-1.5 text-[11px] font-semibold tabular-nums text-primary-foreground ring-1 ring-primary/20 dark:ring-sidebar-border/30";

function getPageSizeOptions(currentPageSize: number) {
  if (DEFAULT_PAGE_SIZE_OPTIONS.includes(currentPageSize)) {
    return DEFAULT_PAGE_SIZE_OPTIONS;
  }

  return [...DEFAULT_PAGE_SIZE_OPTIONS, currentPageSize].sort((a, b) => a - b);
}

export function AgentDataPagination({
  pagination,
  currentPage = 1,
  currentPageSize = 10,
  onPageChange,
  onPageSizeChange,
}: AgentDataPaginationProps) {
  const { tx: i18n } = useLocale();
  const totalPages = pagination.total_pages;
  const canPreviousPage = currentPage > 1;
  const canNextPage = currentPage < totalPages;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <p className={paginationSummaryClass}>
        <Bot className="size-4 text-primary/60 dark:text-primary/70" />
        <span>
          {i18n("Hiện có")}{" "}
          <span className={paginationCountClass}>{pagination.total}</span> agent
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="hidden items-center gap-2 lg:flex">
          <Label htmlFor="agent-rows-per-page" className="text-sm font-medium">
            {i18n("Hiển thị")}
          </Label>
          <Select
            value={`${currentPageSize}`}
            onValueChange={(value) => onPageSizeChange?.(Number(value))}
          >
            <SelectTrigger
              size="sm"
              className={cn("w-18", controlClass)}
              id="agent-rows-per-page"
            >
              <SelectValue placeholder={currentPageSize} />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {getPageSizeOptions(currentPageSize).map((size) => (
                <SelectItem key={size} value={`${size}`} className="rounded-lg">
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <span className="px-1 text-sm font-medium tabular-nums text-foreground">
          {currentPage}
          <span className="mx-1 text-muted-foreground/50">/</span>
          {totalPages}
        </span>

        <Button
          variant="outline"
          size="sm"
          className={`hidden lg:flex ${iconControlClass}`}
          onClick={() => onPageChange?.(1)}
          disabled={!canPreviousPage}
        >
          <span className="sr-only">{i18n("Về đầu")}</span>
          <ChevronsLeft className="size-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={iconControlClass}
          onClick={() => onPageChange?.(currentPage - 1)}
          disabled={!canPreviousPage}
        >
          <span className="sr-only">{i18n("Trang trước")}</span>
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={iconControlClass}
          onClick={() => onPageChange?.(currentPage + 1)}
          disabled={!canNextPage}
        >
          <span className="sr-only">Trang sau</span>
          <ChevronRight className="size-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={`hidden lg:flex ${iconControlClass}`}
          onClick={() => onPageChange?.(totalPages)}
          disabled={!canNextPage}
        >
          <span className="sr-only">{i18n("Về cuối")}</span>
          <ChevronsRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
