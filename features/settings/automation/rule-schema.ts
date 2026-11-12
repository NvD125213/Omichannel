/** Từ vựng điều kiện và hành động cho quy tắc tự động và macro (khớp danh sách cho phép ở backend). */

export type OptionSource = "agent" | "team" | "inbox" | "label";

export interface Option {
  value: string;
  label: string;
}

export interface ConditionDef {
  key: string;
  label: string;
  operators: Option[];
  /** Có `values` thì chọn từ danh sách cố định; có `source` thì lấy từ dữ liệu doanh nghiệp. */
  values?: Option[];
  source?: OptionSource;
}

const IS_ISNOT: Option[] = [
  { value: "equal_to", label: "là" },
  { value: "not_equal_to", label: "không phải" },
];

export const EVENTS: Option[] = [
  { value: "conversation_created", label: "Có hội thoại mới" },
  { value: "message_created", label: "Có tin nhắn mới" },
  { value: "conversation_updated", label: "Hội thoại được cập nhật" },
  { value: "conversation_opened", label: "Hội thoại được mở lại" },
];

export const CONDITIONS: ConditionDef[] = [
  {
    key: "status",
    label: "Trạng thái",
    operators: IS_ISNOT,
    values: [
      { value: "open", label: "Đang mở" },
      { value: "pending", label: "Chờ xử lý" },
      { value: "resolved", label: "Đã giải quyết" },
      { value: "snoozed", label: "Tạm hoãn" },
    ],
  },
  { key: "inbox_id", label: "Kênh chat", operators: IS_ISNOT, source: "inbox" },
  {
    key: "assignee_id",
    label: "Nhân viên phụ trách",
    operators: IS_ISNOT,
    source: "agent",
  },
  { key: "team_id", label: "Đội", operators: IS_ISNOT, source: "team" },
  {
    key: "message_type",
    label: "Loại tin nhắn",
    operators: IS_ISNOT,
    values: [
      { value: "incoming", label: "Khách gửi đến" },
      { value: "outgoing", label: "Nhân viên gửi đi" },
    ],
  },
  {
    key: "content",
    label: "Nội dung tin nhắn",
    operators: [
      { value: "contains", label: "chứa" },
      { value: "does_not_contain", label: "không chứa" },
    ],
  },
  {
    key: "priority",
    label: "Mức ưu tiên",
    operators: IS_ISNOT,
    values: [
      { value: "low", label: "Thấp" },
      { value: "medium", label: "Trung bình" },
      { value: "high", label: "Cao" },
      { value: "urgent", label: "Khẩn cấp" },
    ],
  },
];

export interface ActionDef {
  name: string;
  label: string;
  /** none: không tham số; select: chọn một; labels: chọn nhiều nhãn; text; url */
  input: "none" | "select" | "labels" | "text" | "url";
  source?: OptionSource;
  values?: Option[];
}

export const ACTIONS: ActionDef[] = [
  {
    name: "assign_agent",
    label: "Giao cho nhân viên",
    input: "select",
    source: "agent",
  },
  {
    name: "assign_team",
    label: "Giao cho đội",
    input: "select",
    source: "team",
  },
  { name: "add_label", label: "Gắn nhãn", input: "labels", source: "label" },
  { name: "remove_label", label: "Gỡ nhãn", input: "labels", source: "label" },
  { name: "send_message", label: "Gửi tin nhắn tự động", input: "text" },
  {
    name: "change_priority",
    label: "Đổi mức ưu tiên",
    input: "select",
    values: [
      { value: "low", label: "Thấp" },
      { value: "medium", label: "Trung bình" },
      { value: "high", label: "Cao" },
      { value: "urgent", label: "Khẩn cấp" },
    ],
  },
  {
    name: "resolve_conversation",
    label: "Đánh dấu đã giải quyết",
    input: "none",
  },
  { name: "snooze_conversation", label: "Tạm hoãn hội thoại", input: "none" },
  {
    name: "mute_conversation",
    label: "Tắt thông báo hội thoại",
    input: "none",
  },
  {
    name: "send_webhook_event",
    label: "Gửi sự kiện tới webhook",
    input: "url",
  },
];

export interface ConditionRow {
  key: string;
  operator: string;
  values: string[];
}

export interface ActionRow {
  name: string;
  params: string[];
}

export const newCondition = (): ConditionRow => ({
  key: "status",
  operator: "equal_to",
  values: [],
});

export const newAction = (): ActionRow => ({
  name: "assign_agent",
  params: [],
});

export const conditionDef = (key: string) =>
  CONDITIONS.find((c) => c.key === key);
export const actionDef = (name: string) => ACTIONS.find((a) => a.name === name);

/** Số trong Chatwoot (inbox) giữ nguyên; UUID/chuỗi giữ chuỗi. Giá trị rỗng bị bỏ. */
const clean = (values: string[]) => values.map((v) => v.trim()).filter(Boolean);

export const toConditionsPayload = (rows: ConditionRow[]) =>
  rows.map((row, index) => ({
    attribute_key: row.key,
    filter_operator: row.operator,
    values: clean(row.values).map((v) =>
      row.key === "inbox_id" && /^\d+$/.test(v) ? Number(v) : v,
    ),
    query_operator: index < rows.length - 1 ? "and" : null,
  }));

export const toActionsPayload = (rows: ActionRow[]) =>
  rows.map((row) => ({
    action_name: row.name,
    action_params:
      actionDef(row.name)?.input === "none" ? [] : clean(row.params),
  }));

export const rowsFromConditions = (raw: any): ConditionRow[] =>
  Array.isArray(raw)
    ? raw.map((c) => ({
        key: String(c.attribute_key ?? "status"),
        operator: String(c.filter_operator ?? "equal_to"),
        values: Array.isArray(c.values) ? c.values.map(String) : [],
      }))
    : [];

export const rowsFromActions = (raw: any): ActionRow[] =>
  Array.isArray(raw)
    ? raw.map((a) => ({
        name: String(a.action_name ?? ""),
        params: Array.isArray(a.action_params)
          ? a.action_params.map((p: unknown) =>
              typeof p === "object" ? JSON.stringify(p) : String(p),
            )
          : [],
      }))
    : [];

export const isValidRows = (actions: ActionRow[]) =>
  actions.length > 0 &&
  actions.every((a) => {
    const def = actionDef(a.name);
    if (!def) return false;
    return def.input === "none" || clean(a.params).length > 0;
  });
