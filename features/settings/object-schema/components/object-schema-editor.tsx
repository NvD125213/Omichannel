"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ObjectFieldInput } from "@/features/customers/components/object-field-input";
import { useUpdateObjectSchema } from "@/hooks/object-schema/use-object-schema";
import type {
  ObjectSchema,
  ObjectSchemaField,
} from "@/services/object-schema/service";
import {
  createFieldKey,
  createSectionId,
  FIELD_TYPE_LABELS,
  moveField,
  moveItem,
} from "../utils";
import { FieldDialog } from "./field-dialog";

const ALWAYS_REQUIRED_KEYS = ["name"];

type EditingField = { field: ObjectSchemaField; isNew: boolean };

function FieldRow({
  field,
  isFirst,
  isLast,
  onMove,
  onEdit,
  onHide,
}: {
  field: ObjectSchemaField;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: -1 | 1) => void;
  onEdit: () => void;
  onHide: () => void;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-center gap-3 rounded-md border px-3 py-2">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate text-sm font-medium">{i18n(field.label)}</p>
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary">{i18n(FIELD_TYPE_LABELS[field.type])}</Badge>
          {field.system && <Badge variant="outline">{i18n("Hệ thống")}</Badge>}
          {field.required && <Badge variant="outline">{i18n("Bắt buộc")}</Badge>}
          {field.searchable && <Badge variant="outline">{i18n("Tìm kiếm")}</Badge>}
          {!field.system && field.show_in_list && (
            <Badge variant="outline">{i18n("Danh sách")}</Badge>
          )}
          {field.width === "half" && <Badge variant="outline">{i18n("Nửa hàng")}</Badge>}
        </div>
      </div>
      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          disabled={isFirst}
          aria-label={i18n("Chuyển {label} lên", { label: asText(field.label) })}
          onClick={() => onMove(-1)}
        >
          <ArrowUp className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          disabled={isLast}
          aria-label={i18n("Chuyển {label} xuống", { label: asText(field.label) })}
          onClick={() => onMove(1)}
        >
          <ArrowDown className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={i18n("Sửa {label}", { label: asText(field.label) })}
          onClick={onEdit}
        >
          <Pencil className="size-4" />
        </Button>
        {!field.system && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={i18n("Ẩn {label}", { label: asText(field.label) })}
            onClick={onHide}
          >
            <EyeOff className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

export function ObjectSchemaEditor({ schema }: { schema: ObjectSchema }) {
  const { tx: i18n } = useLocale();
  const [sections, setSections] = useState(schema.sections);
  const [fields, setFields] = useState(schema.fields);
  const [editing, setEditing] = useState<EditingField | null>(null);
  const updateSchema = useUpdateObjectSchema(schema.object_type);

  const savedKeys = useMemo(
    () => new Set(schema.fields.map((field) => field.key)),
    [schema.fields],
  );
  const isDirty =
    JSON.stringify({ sections, fields }) !==
    JSON.stringify({ sections: schema.sections, fields: schema.fields });

  const activeFields = fields.filter((field) => field.active);
  const hiddenFields = fields.filter((field) => !field.active);
  const fieldsOf = (sectionId: string) =>
    activeFields.filter((field) => field.section_id === sectionId);

  const startNewField = (sectionId: string) =>
    setEditing({
      isNew: true,
      field: {
        key: "",
        label: "",
        type: "text",
        section_id: sectionId,
        width: "full",
        required: false,
        searchable: true,
        show_in_list: false,
        active: true,
        system: false,
        options: [],
      },
    });

  const saveField = (field: ObjectSchemaField) => {
    setFields((prev) =>
      editing?.isNew
        ? [...prev, { ...field, key: createFieldKey(field.label, prev) }]
        : prev.map((item) => (item.key === field.key ? field : item)),
    );
    setEditing(null);
  };

  const setFieldActive = (key: string, active: boolean) =>
    setFields((prev) =>
      prev.map((field) => {
        if (field.key !== key) return field;
        const sectionExists = sections.some((s) => s.id === field.section_id);
        return {
          ...field,
          active,
          section_id: sectionExists ? field.section_id : sections[0].id,
        };
      }),
    );

  const addSection = () =>
    setSections((prev) => [
      ...prev,
      {
        id: createSectionId(prev.map((section) => section.id)),
        title: `Nhóm ${prev.length + 1}`,
      },
    ]);

  const renameSection = (id: string, title: string) =>
    setSections((prev) =>
      prev.map((section) =>
        section.id === id ? { ...section, title } : section,
      ),
    );

  const hasEmptySectionTitle = sections.some((s) => !s.title.trim());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={!isDirty || updateSchema.isPending}
          onClick={() => {
            setSections(schema.sections);
            setFields(schema.fields);
          }}
        >
          {i18n("Hoàn tác")}
        </Button>
        <Button
          type="button"
          disabled={!isDirty || hasEmptySectionTitle || updateSchema.isPending}
          onClick={() =>
            updateSchema.mutate({
              version: schema.version,
              tenant_id: schema.tenant_id,
              sections,
              fields,
            })
          }
        >
          {updateSchema.isPending ? i18n("Đang lưu...") : i18n("Lưu cấu hình")}
        </Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          {sections.map((section, index) => {
            const sectionFields = fieldsOf(section.id);
            return (
              <Card key={section.id}>
                <CardHeader className="flex flex-row items-center gap-2">
                  <Input
                    value={section.title}
                    maxLength={100}
                    aria-label={i18n("Tên nhóm thông tin")}
                    onChange={(event) =>
                      renameSection(section.id, event.target.value)
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    disabled={index === 0}
                    aria-label={i18n("Chuyển nhóm {title} lên", { title: asText(section.title) })}
                    onClick={() =>
                      setSections((prev) => moveItem(prev, index, -1))
                    }
                  >
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    disabled={index === sections.length - 1}
                    aria-label={i18n("Chuyển nhóm {title} xuống", { title: asText(section.title) })}
                    onClick={() =>
                      setSections((prev) => moveItem(prev, index, 1))
                    }
                  >
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    disabled={sectionFields.length > 0 || sections.length === 1}
                    title={i18n("Chỉ xóa được nhóm không còn trường nào")}
                    aria-label={i18n("Xóa nhóm {title}", { title: asText(section.title) })}
                    onClick={() =>
                      setSections((prev) =>
                        prev.filter((item) => item.id !== section.id),
                      )
                    }
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2">
                  {sectionFields.map((field, fieldIndex) => (
                    <FieldRow
                      key={field.key}
                      field={field}
                      isFirst={fieldIndex === 0}
                      isLast={fieldIndex === sectionFields.length - 1}
                      onMove={(direction) =>
                        setFields((prev) =>
                          moveField(prev, field.key, direction),
                        )
                      }
                      onEdit={() => setEditing({ field, isNew: false })}
                      onHide={() => setFieldActive(field.key, false)}
                    />
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => startNewField(section.id)}
                  >
                    <Plus className="size-4" />
                    {i18n("Thêm trường")}
                  </Button>
                </CardContent>
              </Card>
            );
          })}

          <Button type="button" variant="outline" onClick={addSection}>
            <Plus className="size-4" />
            {i18n("Thêm nhóm thông tin")}
          </Button>

          {hiddenFields.length > 0 && (
            <section className="space-y-2">
              <div>
                <h4 className="text-sm font-medium">{i18n("Trường đã ẩn")}</h4>
                <p className="text-muted-foreground text-xs">
                  {i18n("Dữ liệu đã nhập vẫn được giữ và sẽ hiện lại khi khôi phục.")}
                </p>
              </div>
              {hiddenFields.map((field) => (
                <div
                  key={field.key}
                  className="flex items-center justify-between gap-3 rounded-md border border-dashed px-3 py-2"
                >
                  <span className="truncate text-sm">{i18n(field.label)}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setFieldActive(field.key, true)}
                  >
                    <RotateCcw className="size-4" />
                    {i18n("Khôi phục")}
                  </Button>
                </div>
              ))}
            </section>
          )}
        </div>

        <aside className="space-y-3 self-start xl:sticky xl:top-0">
          <div>
            <h4 className="text-sm font-medium">{i18n("Xem trước biểu mẫu")}</h4>
            <p className="text-muted-foreground text-xs">
              {i18n("Bố cục khi thêm hoặc sửa khách hàng.")}
            </p>
          </div>
          <div className="space-y-4 rounded-md border p-4">
            {sections.map((section) => {
              const sectionFields = fieldsOf(section.id);
              if (!sectionFields.length) return null;
              return (
                <div key={section.id} className="space-y-3">
                  {sections.length > 1 && (
                    <p className="text-sm font-medium">{i18n(section.title)}</p>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    {sectionFields.map((field) => (
                      <div
                        key={field.key}
                        className={`space-y-1.5 ${field.width === "half" ? "" : "col-span-2"}`}
                      >
                        <Label className="text-xs">
                          {i18n(field.label)}
                          {field.required && (
                            <span className="text-destructive"> *</span>
                          )}
                        </Label>
                        <ObjectFieldInput
                          field={field}
                          value={field.type === "multi_select" ? [] : ""}
                          disabled
                          onChange={() => undefined}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {editing && (
        <FieldDialog
          field={editing.field}
          isNew={editing.isNew}
          typeLocked={editing.field.system || savedKeys.has(editing.field.key)}
          requiredLocked={ALWAYS_REQUIRED_KEYS.includes(editing.field.key)}
          sections={sections}
          onCancel={() => setEditing(null)}
          onSave={saveField}
        />
      )}
    </div>
  );
}
