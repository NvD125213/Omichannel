"use client";

import {
  ActiveFilterChips,
  type ActiveFilterChip,
} from "@/components/active-filter-chips";
import { AppBreadcrumb } from "@/components/breadcrumb";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable } from "@/features/tickets/ticket-list/components/ticket-list-data-table";
import { TicketCreateSheet } from "@/features/tickets/ticket-list/components/ticket-sheet-sidebar";
import type { Ticket } from "@/features/tickets/ticket-list/utils/ticket-schema";
import {
  useAssignTicket,
  useDeleteTicket,
  useGetTickets,
  useUpdateTicket,
} from "@/hooks/ticket/ticket-list/use-ticket-list";
import { useGetTags } from "@/hooks/tag/use-tag-ticket";
import { IconReportMoney } from "@tabler/icons-react";
import {
  Home,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Pause,
  Play,
  Ban,
  ArrowUp,
  ArrowDown,
  Minus,
  Zap,
  Flame,
  ListTodo,
  Signal,
  PlusCircle,
  TimerOff,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import {
  NumberParam,
  StringParam,
  ArrayParam,
  useQueryParams,
  withDefault,
} from "use-query-params";
import {
  NavigationRailFilter,
  type FilterOption,
  type TagItem,
  type ColumnOption,
} from "@/components/navigation-rail-filter";
import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { track } from "@/lib/track";
import { TicketKanbanBoard } from "@/features/tickets/ticket-list/components/ticket-kanban-board";
import { useStatusTicket } from "@/hooks/ticket/ticket-list/use-ticket-list";
import {
  getSlaLabel,
  TicketSlaFilter,
} from "@/features/tickets/ticket-sla/components/ticket-sla-badge";
import { Button } from "@/components/ui/button";
import type { ActionTicketRequest } from "@/services/ticket/tickets/action-tickets";

export enum TicketStatus {
  PENDING = "pending",
  OPEN = "open",
  IN_PROGRESS = "in_progress",
  ON_HOLD = "on_hold",
  RESOLVED = "resolved",
  CLOSED = "closed",
  CANCELLED = "cancelled",
}

export enum TicketPriority {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  URGENT = "urgent",
  CRITICAL = "critical",
}

const STATUS_COLUMN_OPTIONS: ColumnOption[] = [
  { id: TicketStatus.PENDING, label: "Đang chờ" },
  { id: TicketStatus.OPEN, label: "Đang mở" },
  { id: TicketStatus.IN_PROGRESS, label: "Đang xử lý" },
  { id: TicketStatus.ON_HOLD, label: "Tạm dừng" },
  { id: TicketStatus.RESOLVED, label: "Đã giải quyết" },
  { id: TicketStatus.CLOSED, label: "Đã đóng" },
  { id: TicketStatus.CANCELLED, label: "Đã hủy" },
];

const TICKET_VIEWS = [
  { id: "all", label: "Tất cả" },
  { id: "mine", label: "Của tôi" },
  { id: "unassigned", label: "Chưa giao" },
  { id: "at_risk", label: "Sắp trễ SLA" },
  { id: "breached", label: "Đã trễ SLA" },
];

// Status options với icons
const statusOptions: FilterOption[] = [
  {
    value: TicketStatus.PENDING,
    label: "Đang chờ",
    icon: <Clock className="size-4" />,
  },
  {
    value: TicketStatus.OPEN,
    label: "Đang mở",
    icon: <Play className="size-4" />,
  },
  {
    value: "in_progress",
    label: "Đang xử lý",
    icon: <AlertCircle className="size-4" />,
  },
  { value: "on_hold", label: "Tạm dừng", icon: <Pause className="size-4" /> },
  {
    value: "resolved",
    label: "Đã giải quyết",
    icon: <CheckCircle className="size-4" />,
  },
  { value: "closed", label: "Đã đóng", icon: <XCircle className="size-4" /> },
  { value: "cancelled", label: "Đã hủy", icon: <Ban className="size-4" /> },
];

// Priority options với icons
const priorityOptions: FilterOption[] = [
  { value: "low", label: "Thấp", icon: <ArrowDown className="size-4" /> },
  { value: "medium", label: "Trung bình", icon: <Minus className="size-4" /> },
  { value: "high", label: "Cao", icon: <ArrowUp className="size-4" /> },
  { value: "urgent", label: "Khẩn cấp", icon: <Zap className="size-4" /> },
  {
    value: "critical",
    label: "Rất khẩn cấp",
    icon: <Flame className="size-4" />,
  },
];

/**
 * Component chứa logic và UI chính của trang Ticket List
 * Chỉ được render khi đã qua lớp bảo mật
 */
function TicketListPageContent() {
  // State để quản lý delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingTicket, setDeletingTicket] = useState<Ticket | null>(null);

  // View mode state
  const [viewMode, setViewMode] = useState<"list" | "kanban">("kanban");
  // Kanban chia ticket cho nhiều cột nên cần tải nhiều hơn một trang của bảng
  const [kanbanPageSize, setKanbanPageSize] = useState(100);
  const { mutateAsync: updateTicketStatus } = useStatusTicket();
  const { mutate: assignTicket } = useAssignTicket();
  const { mutate: updateTicket } = useUpdateTicket();
  const { user } = useAuth();

  // State để quản lý edit sheet
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({});
  const [railLayoutAnimating, setRailLayoutAnimating] = useState(false);

  // Sync query params with URL - with default values
  const [query, setQuery] = useQueryParams({
    page: withDefault(NumberParam, 1),
    page_size: withDefault(NumberParam, 10),
    code: StringParam,
    status: StringParam,
    priority: StringParam,
    template_id: StringParam,
    flow_id: StringParam,
    created_by: StringParam,
    assigned_to: StringParam,
    tag_ids: ArrayParam,
    sla_status: StringParam,
    view: StringParam,
  });

  // Set default query params in URL on mount
  useEffect(() => {
    // Only set if not already in URL
    if (query.page === 1 && query.page_size === 10) {
      setQuery({ page: 1, page_size: 10 }, "replaceIn");
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { data: tagsData } = useGetTags({ page: 1, page_size: 100 });

  const tagItems: TagItem[] = useMemo(() => {
    const tags = tagsData?.data?.tags || [];
    return tags.map((tag: any) => ({
      id: tag.id,
      label: tag.name,
      color: tag.color || "default",
    }));
  }, [tagsData]);

  // Fetch tickets with query params
  const { data, isLoading } = useGetTickets({
    page: query.page,
    page_size: viewMode === "kanban" ? kanbanPageSize : query.page_size,
    code: query.code || undefined,
    status: query.status || undefined,
    priority: query.priority || undefined,
    template_id: query.template_id || undefined,
    flow_id: query.flow_id || undefined,
    created_by: query.created_by || undefined,
    assigned_to:
      query.view === "mine" ? user?.id : query.assigned_to || undefined,
    unassigned: query.view === "unassigned" || undefined,
    tag_ids: query.tag_ids || undefined,
    sla_status:
      query.view === "at_risk" || query.view === "breached"
        ? query.view
        : query.sla_status || undefined,
    with_status_counts: viewMode === "kanban" || undefined,
  });

  const tickets: Ticket[] = useMemo(
    () => (data?.data?.items as unknown as Ticket[]) || [],
    [data],
  );

  // Xử lý xóa ticket
  const { mutateAsync: deleteTicket } = useDeleteTicket();

  const handleDeleteTicket = (id: string) => {
    const ticket = tickets.find((t) => t.code === id || t.id === id);
    if (ticket) {
      setDeletingTicket(ticket);
      setDeleteDialogOpen(true);
    }
  };

  const handleConfirmDelete = async () => {
    if (deletingTicket?.id) {
      await deleteTicket(deletingTicket.id);
      setDeleteDialogOpen(false);
      setDeletingTicket(null);
    }
  };

  const handleEditTicket = (ticket: Ticket) => {
    setEditingTicket(ticket);
    setEditSheetOpen(true);
  };

  const handleUpdateTicketStatus = async (
    ticket: Ticket,
    newStatus: string,
  ) => {
    if (!ticket.id) return false;

    // Hook đã toast lý do từ chối; chỉ cần báo kết quả để Kanban hoàn tác
    try {
      const response = await updateTicketStatus({
        id: ticket.id,
        payload: { status: newStatus },
      });
      return response.status_code < 400;
    } catch {
      return false;
    }
  };

  // Filter handlers
  const handleSearchChange = (value: string) => {
    setQuery({ code: value || undefined, page: 1 });
  };

  const handleStatusChange = (value: string) => {
    setQuery({ status: value || undefined, page: 1 });
  };

  const handlePriorityChange = (value: string) => {
    setQuery({ priority: value || undefined, page: 1 });
  };

  const handleTagSelect = (tagId: string) => {
    const currentTags = (query.tag_ids || []).filter(
      (id): id is string => id !== null,
    );
    if (!currentTags.includes(tagId)) {
      setQuery({ tag_ids: [...currentTags, tagId], page: 1 });
    }
  };

  const handleTagRemove = (tagId: string) => {
    const currentTags = (query.tag_ids || []).filter(
      (id): id is string => id !== null,
    );
    setQuery({
      tag_ids: currentTags.filter((id) => id !== tagId),
      page: 1,
    });
  };

  const handleClearFilters = () => {
    setQuery({
      code: undefined,
      status: undefined,
      priority: undefined,
      template_id: undefined,
      flow_id: undefined,
      created_by: undefined,
      assigned_to: undefined,
      tag_ids: undefined,
      sla_status: undefined,
      view: undefined,
      page: 1,
    });
  };

  const handleAssignToMe = (ticket: Ticket) => {
    if (ticket.id && user?.id) {
      track("kanban_quick_action");
      assignTicket({ id: ticket.id, payload: { assigned_to: user.id } });
    }
  };

  const handleChangePriority = (ticket: Ticket, priority: string) => {
    if (ticket.id) {
      track("kanban_quick_action");
      updateTicket({
        id: ticket.id,
        payload: { priority } as ActionTicketRequest,
      });
    }
  };

  // Phím N tạo ticket, trừ khi đang gõ trong ô nhập
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        event.key.toLowerCase() !== "n" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        target.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      ) {
        return;
      }
      event.preventDefault();
      setEditingTicket(null);
      setEditSheetOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleRailLayoutTransition = useCallback((animating: boolean) => {
    setRailLayoutAnimating(animating);
  }, []);

  const handleKanbanPageChange = useCallback(
    (page: number) => setQuery({ page }),
    [setQuery],
  );

  const handleKanbanPageSizeChange = useCallback(
    (pageSize: number) => {
      setKanbanPageSize(pageSize);
      setQuery({ page: 1 });
    },
    [setQuery],
  );

  const handleViewModeChange = useCallback(
    (mode: "list" | "kanban") => {
      setViewMode(mode);
      setQuery({ page: 1 });
    },
    [setQuery],
  );

  const selectedTagIds = useMemo(
    () => (query.tag_ids || []).filter((id): id is string => id !== null),
    [query.tag_ids],
  );

  const optionLabel = (options: FilterOption[], value: string) =>
    options.find((option) => option.value === value)?.label ?? value;

  const activeChips: ActiveFilterChip[] = [
    ...(query.code
      ? [
          {
            key: "code",
            label: `Mã: ${query.code}`,
            onRemove: () => handleSearchChange(""),
          },
        ]
      : []),
    ...(query.status
      ? [
          {
            key: "status",
            label: optionLabel(statusOptions, query.status),
            onRemove: () => handleStatusChange(""),
          },
        ]
      : []),
    ...(query.priority
      ? [
          {
            key: "priority",
            label: `Ưu tiên: ${optionLabel(priorityOptions, query.priority)}`,
            onRemove: () => handlePriorityChange(""),
          },
        ]
      : []),
    ...(query.sla_status
      ? [
          {
            key: "sla",
            label: `SLA: ${getSlaLabel(query.sla_status)}`,
            onRemove: () => setQuery({ sla_status: undefined, page: 1 }),
          },
        ]
      : []),
    ...selectedTagIds.map((tagId) => ({
      key: `tag-${tagId}`,
      label: tagItems.find((tag) => tag.id === tagId)?.label ?? "Tag",
      onRemove: () => handleTagRemove(tagId),
    })),
  ];

  const loadedCount = tickets.length;
  const totalCount = data?.data?.total ?? 0;

  const handleColumnVisibilityChange = (columnId: string, visible: boolean) => {
    setColumnVisibility((prev) => ({
      ...prev,
      [columnId]: visible,
    }));
  };

  return (
    <div className="flex h-full bg-transparent relative">
      {/* Navigation Rail Filter */}
      <NavigationRailFilter
        searchPlaceholder="Tìm kiếm theo mã ticket..."
        onSearchChange={handleSearchChange}
        searchDebounceMs={500}
        appliedSearch={query.code ?? ""}
        selectLabel="Trạng thái"
        selectPlaceholder="Chọn trạng thái"
        selectOptions={statusOptions}
        selectValue={query.status || undefined}
        onSelectChange={handleStatusChange}
        selectIcon={<ListTodo className="size-full" />}
        select2Label="Độ ưu tiên"
        select2Placeholder="Chọn độ ưu tiên"
        select2Options={priorityOptions}
        select2Value={query.priority || undefined}
        onSelect2Change={handlePriorityChange}
        select2Icon={<Signal className="size-full" />}
        tags={tagItems}
        selectedTags={selectedTagIds}
        onTagSelect={handleTagSelect}
        onTagRemove={handleTagRemove}
        onClearAll={handleClearFilters}
        onApplyFilters={() => {}}
        orientation={"vertical"}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        columnOptions={viewMode === "kanban" ? STATUS_COLUMN_OPTIONS : undefined}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        kanbanPage={query.page ?? 1}
        kanbanPageSize={kanbanPageSize}
        kanbanTotalPages={data?.data?.total_pages ?? 1}
        kanbanTotal={data?.data?.total ?? 0}
        onKanbanPageChange={handleKanbanPageChange}
        onKanbanPageSizeChange={handleKanbanPageSizeChange}
        onLayoutTransitionChange={handleRailLayoutTransition}
        extraActiveFilterCount={query.sla_status ? 1 : 0}
        extraPanelContent={
          <div className="space-y-2">
            <label className="text-foreground flex items-center gap-2 text-sm font-medium">
              <TimerOff className="text-muted-foreground size-4" />
              SLA
            </label>
            <TicketSlaFilter
              className="h-10 w-full"
              value={query.sla_status || undefined}
              onChange={(value) => setQuery({ sla_status: value, page: 1 })}
            />
          </div>
        }
      />

      {/* Main Content */}
      <div
        className={cn(
          "min-w-0 flex-1 text-foreground animate-in fade-in duration-500 overflow-auto",
          railLayoutAnimating && "pointer-events-none",
        )}
      >
        <div className="@container/main px-4 py-3 lg:px-6 gap-3 h-full flex flex-col">
          <div className="flex items-center justify-between shrink-0">
            <AppBreadcrumb
              items={[
                { label: "Trang chủ", href: "/", icon: <Home className="size-4" /> },
                {
                  label: "Quản lý ticket",
                  href: "/tickets",
                  icon: <IconReportMoney className="size-4" />,
                },
              ]}
            />
          </div>

          <div
            role="group"
            aria-label="Chế độ xem ticket"
            className="flex shrink-0 flex-wrap gap-1"
          >
            {TICKET_VIEWS.map((view) => {
              const active = (query.view ?? "all") === view.id;
              return (
                <Button
                  key={view.id}
                  type="button"
                  size="sm"
                  variant={active ? "secondary" : "ghost"}
                  aria-pressed={active}
                  className="h-8 px-3 text-xs sm:h-7 sm:px-2.5"
                  onClick={() => {
                    if (view.id !== "all") track("ticket_view_used");
                    setQuery({
                      view: view.id === "all" ? undefined : view.id,
                      page: 1,
                    });
                  }}
                >
                  {view.label}
                </Button>
              );
            })}
          </div>

          {/* Data toolbar: List đã có toolbar bên trong DataTable */}
          {viewMode === "kanban" && (
            <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2">
              <h2 className="text-foreground text-lg font-semibold">
                Quản lý Ticket
              </h2>
              <span className="text-muted-foreground text-sm">
                {totalCount > loadedCount
                  ? `Đang hiện ${loadedCount}/${totalCount} ticket, chuyển trang trong Bộ lọc`
                  : `${totalCount} ticket`}
              </span>
              <ActiveFilterChips
                chips={activeChips}
                onClearAll={handleClearFilters}
              />
              <Button
                size="sm"
                className="ml-auto h-8 gap-1"
                title="Phím tắt: N"
                onClick={() => {
                  setEditingTicket(null);
                  setEditSheetOpen(true);
                }}
              >
                <PlusCircle className="size-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Thêm mới
                </span>
              </Button>
            </div>
          )}
          {viewMode === "list" && (
            <ActiveFilterChips
              chips={activeChips}
              onClearAll={handleClearFilters}
            />
          )}

          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col gap-4",
              viewMode === "kanban" &&
                railLayoutAnimating &&
                "[contain:layout_paint] [&_.kanban-board-root]:[content-visibility:auto]",
            )}
          >
            {viewMode === "list" ? (
              <DataTable
                tickets={tickets}
                totalPages={data?.data?.total_pages || 1}
                totalRecords={data?.data?.total || 0}
                onDeleteTicket={handleDeleteTicket}
                onEditTicket={handleEditTicket}
                isLoading={isLoading}
              />
            ) : (
              <TicketKanbanBoard
                tickets={tickets}
                onTicketUpdate={handleUpdateTicketStatus}
                isLoading={isLoading}
                onDeleteTicket={handleDeleteTicket}
                onEditTicket={handleEditTicket}
                visibleStatuses={columnVisibility}
                statusCounts={
                  query.status ? undefined : data?.data?.status_counts
                }
                onAssignToMe={handleAssignToMe}
                onChangePriority={handleChangePriority}
              />
            )}
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title="Xóa Ticket"
          description={
            <span>
              Bạn có chắc chắn muốn xóa ticket{" "}
              <span className="font-semibold">{deletingTicket?.code}</span>?
            </span>
          }
          confirmText="Xóa"
          cancelText="Hủy"
          onConfirm={handleConfirmDelete}
          confirmVariant="destructive"
        />

        {/* Edit Ticket Sheet */}
        <TicketCreateSheet
          ticket={editingTicket}
          open={editSheetOpen}
          onOpenChange={(open) => {
            setEditSheetOpen(open);
            if (!open) {
              setEditingTicket(null);
            }
          }}
        />
      </div>
    </div>
  );
}

/**
 * TicketListPage Wrapper
 * Đóng vai trò Guard: Check quyền -> Nếu OK mới render Content
 * Ngăn chặn việc execute hooks/api calls khi chưa có quyền
 */
export default function TicketListPage() {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_TICKETS]}>
      <TicketListPageContent />
    </ProtectedRoute>
  );
}
