"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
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
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-0.5">
        <Label htmlFor={id}>{i18n(label)}</Label>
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
  const { tx: i18n } = useLocale();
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
          <DialogTitle>{isNew ? i18n("Thêm trường") : i18n("Sửa trường")}</DialogTitle>
          <DialogDescription>
            {i18n("Thay đổi áp dụng cho tất cả khách hàng của doanh nghiệp sau khi lưu.")}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto px-1">
          <div className="space-y-2">
            <Label htmlFor="field-label">{i18n("Tên trường")}</Label>
            <Input
              id="field-label"
              value={draft.label}
              maxLength={100}
              placeholder={i18n("Ví dụ: Ngày sinh")}
              onChange={(event) => update({ label: event.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{i18n("Kiểu dữ liệu")}</Label>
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
                  {i18n("Không đổi được kiểu dữ liệu sau khi đã lưu.")}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>{i18n("Độ rộng")}</Label>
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
                  <SelectItem value="full">{i18n("Cả hàng")}</SelectItem>
                  <SelectItem value="half">{i18n("Nửa hàng")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isChoice && (
            <div className="space-y-2">
              <Label>{i18n("Danh sách lựa chọn")}</Label>
              {options.map(
                (option, index) =>
                  option.active && (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        value={option.label}
                        maxLength={100}
                        placeholder={i18n("Tên lựa chọn")}
                        aria-label={i18n("Lựa chọn {v0}", { v0: asText(index + 1) })}
                        onChange={(event) =>
                          updateOption(index, event.target.value)
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0"
                        aria-label={i18n("Xóa lựa chọn {label}", { label: asText(option.label) })}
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
                {i18n("Thêm lựa chọn")}
              </Button>
              {hasDuplicateOption && (
                <p className="text-destructive text-xs">
                  {i18n("Tên lựa chọn bị trùng.")}
                </p>
              )}
              {!isNew && (
                <p className="text-muted-foreground text-xs">
                  {i18n("Khách hàng đang dùng lựa chọn đã xóa vẫn giữ giá trị đó.")}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>{i18n("Nhóm thông tin")}</Label>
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
                    {i18n(section.title)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <ToggleRow
            id="field-required"
            label={i18n("Bắt buộc")}
            description={i18n("Phải nhập khi tạo hoặc sửa khách hàng.")}
            checked={draft.required}
            disabled={requiredLocked}
            onChange={(required) => update({ required })}
          />
          <ToggleRow
            id="field-searchable"
            label={i18n("Tìm kiếm được")}
            description={i18n("Ô tìm kiếm khách hàng sẽ tìm cả trong trường này.")}
            checked={draft.searchable}
            disabled={draft.system}
            onChange={(searchable) => update({ searchable })}
          />
          <ToggleRow
            id="field-list"
            label={i18n("Hiện ở danh sách")}
            description={i18n("Thêm một cột trong bảng khách hàng.")}
            checked={draft.show_in_list}
            disabled={draft.system}
            onChange={(show_in_list) => update({ show_in_list })}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            {i18n("Hủy")}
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
            {isNew ? i18n("Thêm trường") : i18n("Áp dụng")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
