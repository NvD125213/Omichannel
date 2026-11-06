import type {
  ObjectFieldOption,
  ObjectFieldType,
  ObjectSchemaField,
} from "@/services/object-schema/service";

export const FIELD_TYPE_LABELS: Record<ObjectFieldType, string> = {
  text: "Văn bản",
  phone: "Số điện thoại",
  email: "Email",
  date: "Ngày tháng",
  select: "Danh sách thả xuống (chọn một)",
  radio: "Nút radio (chọn một)",
  multi_select: "Ô tick (chọn nhiều)",
};

export function isChoiceType(type: ObjectFieldType) {
  return type === "select" || type === "radio" || type === "multi_select";
}

function slugify(label: string) {
  const slug = label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 45);
  if (!slug) return "field";
  return /^[a-z]/.test(slug) ? slug : `f_${slug}`;
}

function uniqueSlug(label: string, taken: Set<string>) {
  const base = slugify(label);
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}_${suffix}`)) suffix += 1;
  return `${base}_${suffix}`;
}

/** Key cố định của trường mới, tạo từ nhãn và không trùng key đang có. */
export function createFieldKey(label: string, fields: ObjectSchemaField[]) {
  return uniqueSlug(label, new Set(fields.map((field) => field.key)));
}

/** Gán value cố định cho lựa chọn mới; lựa chọn đã có giữ nguyên value. */
export function assignOptionValues(options: ObjectFieldOption[]) {
  const taken = new Set(options.map((option) => option.value).filter(Boolean));
  return options.map((option) => {
    const label = option.label.trim();
    if (option.value) return { ...option, label };
    const value = uniqueSlug(label, taken);
    taken.add(value);
    return { ...option, label, value };
  });
}

export function createSectionId(sectionIds: string[]) {
  let index = sectionIds.length + 1;
  while (sectionIds.includes(`section_${index}`)) index += 1;
  return `section_${index}`;
}

/** Đổi chỗ với trường liền kề trong cùng nhóm. */
export function moveField(
  fields: ObjectSchemaField[],
  key: string,
  direction: -1 | 1,
) {
  const index = fields.findIndex((field) => field.key === key);
  const current = fields[index];
  let target = index + direction;
  while (
    fields[target] &&
    (fields[target].section_id !== current.section_id || !fields[target].active)
  ) {
    target += direction;
  }
  if (!fields[target]) return fields;
  const next = [...fields];
  next[index] = fields[target];
  next[target] = current;
  return next;
}

export function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
