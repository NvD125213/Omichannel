"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type {
  ObjectFieldType,
  ObjectFieldWidth,
  ObjectSchemaField,
  ObjectSchemaSection,
} from "@/services/object-schema/service";
import { assignOptionValues, FIELD_TYPE_LABELS, isChoiceType } from "../utils";

interface FieldDialogProps {
  field: ObjectSchemaField;
  isNew: boolean;
  typeLocked: boolean;
  requiredLocked: boolean;
  sections: ObjectSchemaSection[];
  onCancel: () => void;
  onSave: (field: ObjectSchemaField) => void;
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-0.5">
        <Label htmlFor={id}>{label}</Label>
        <p className="text-muted-foreground text-xs">{description}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

export function FieldDialog({
  field,
  isNew,
  typeLocked,
  requiredLocked,
  sections,
  onCancel,
  onSave,
}: FieldDialogProps) {
  const [draft, setDraft] = useState(field);
  const update = (changes: Partial<ObjectSchemaField>) =>
    setDraft((prev) => ({ ...prev, ...changes }));
  const label = draft.label.trim();

  const isChoice = isChoiceType(draft.type);
  const options = draft.options ?? [];
  const activeOptions = options.filter((option) => option.active);
  const optionLabels = activeOptions.map((option) =>
    option.label.trim().toLowerCase(),
  );
  const hasDuplicateOption = new Set(optionLabels).size !== optionLabels.length;
  const optionsValid =
    !isChoice ||
    (activeOptions.length > 0 &&
      optionLabels.every(Boolean) &&
      !hasDuplicateOption);

  const updateOption = (index: number, optionLabel: string) =>
    update({
      options: options.map((option, itemIndex) =>
        itemIndex === index ? { ...option, label: optionLabel } : option,
      ),
    });

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? "Thêm trường" : "Sửa trường"}</DialogTitle>
          <DialogDescription>
            Thay đổi áp dụng cho tất cả khách hàng của doanh nghiệp sau khi lưu.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto px-1">
          <div className="space-y-2">
            <Label htmlFor="field-label">Tên trường</Label>
            <Input
              id="field-label"
              value={draft.label}
              maxLength={100}
              placeholder="Ví dụ: Ngày sinh"
              onChange={(event) => update({ label: event.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Kiểu dữ liệu</Label>
              <Select
                value={draft.type}
                disabled={typeLocked}
                onValueChange={(type) =>
                  update({ type: type as ObjectFieldType })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(FIELD_TYPE_LABELS).map(([value, text]) => (
                    <SelectItem key={value} value={value}>
                      {text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {typeLocked && (
                <p className="text-muted-foreground text-xs">
                  Không đổi được kiểu dữ liệu sau khi đã lưu.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Độ rộng</Label>
              <Select
                value={draft.width}
                onValueChange={(width) =>
                  update({ width: width as ObjectFieldWidth })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full">Cả hàng</SelectItem>
                  <SelectItem value="half">Nửa hàng</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isChoice && (
            <div className="space-y-2">
              <Label>Danh sách lựa chọn</Label>
              {options.map(
                (option, index) =>
                  option.active && (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        value={option.label}
                        maxLength={100}
                        placeholder="Tên lựa chọn"
                        aria-label={`Lựa chọn ${index + 1}`}
                        onChange={(event) =>
                          updateOption(index, event.target.value)
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0"
                        aria-label={`Xóa lựa chọn ${option.label}`}
                        onClick={() =>
                          update({
                            options: options.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          })
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ),
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  update({
                    options: [
                      ...options,
                      { value: "", label: "", active: true },
                    ],
                  })
                }
              >
                <Plus className="size-4" />
                Thêm lựa chọn
              </Button>
              {hasDuplicateOption && (
                <p className="text-destructive text-xs">
                  Tên lựa chọn bị trùng.
                </p>
              )}
              {!isNew && (
                <p className="text-muted-foreground text-xs">
                  Khách hàng đang dùng lựa chọn đã xóa vẫn giữ giá trị đó.
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>Nhóm thông tin</Label>
            <Select
              value={draft.section_id}
              onValueChange={(section_id) => update({ section_id })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sections.map((section) => (
                  <SelectItem key={section.id} value={section.id}>
                    {section.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <ToggleRow
            id="field-required"
            label="Bắt buộc"
            description="Phải nhập khi tạo hoặc sửa khách hàng."
            checked={draft.required}
            disabled={requiredLocked}
            onChange={(required) => update({ required })}
          />
          <ToggleRow
            id="field-searchable"
            label="Tìm kiếm được"
            description="Ô tìm kiếm khách hàng sẽ tìm cả trong trường này."
            checked={draft.searchable}
            disabled={draft.system}
            onChange={(searchable) => update({ searchable })}
          />
          <ToggleRow
            id="field-list"
            label="Hiện ở danh sách"
            description="Thêm một cột trong bảng khách hàng."
            checked={draft.show_in_list}
            disabled={draft.system}
            onChange={(show_in_list) => update({ show_in_list })}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Hủy
          </Button>
          <Button
            type="button"
            disabled={!label || !optionsValid}
            onClick={() =>
              onSave({
                ...draft,
                label,
                options: isChoice ? assignOptionValues(options) : [],
              })
            }
          >
            {isNew ? "Thêm trường" : "Áp dụng"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
