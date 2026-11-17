"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { format, isValid, parse } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  CustomFieldValue,
  ObjectSchemaField,
} from "@/services/object-schema/service";

const ISO_DATE = "yyyy-MM-dd";
const DISPLAY_DATE = "dd/MM/yyyy";
const NO_SELECTION = "__none__";

function parseIsoDate(value: string) {
  const parsed = parse(value, ISO_DATE, new Date());
  return isValid(parsed) ? parsed : undefined;
}

export function formatObjectFieldValue(
  field: Pick<ObjectSchemaField, "type" | "options">,
  value: unknown,
) {
  const optionLabel = (optionValue: string) =>
    field.options?.find((option) => option.value === optionValue)?.label ??
    optionValue;

  if (Array.isArray(value)) return value.map(optionLabel).join(", ");
  if (typeof value !== "string" || !value) return "";
  if (field.type === "select" || field.type === "radio") {
    return optionLabel(value);
  }
  if (field.type !== "date") return value;
  const parsed = parseIsoDate(value);
  return parsed ? format(parsed, DISPLAY_DATE) : value;
}

interface ObjectFieldInputProps {
  field: Pick<ObjectSchemaField, "type" | "label" | "required" | "options">;
  value: CustomFieldValue;
  onChange: (value: CustomFieldValue) => void;
  onBlur?: () => void;
  className?: string;
  disabled?: boolean;
}

export function ObjectFieldInput({
  field,
  value,
  onChange,
  onBlur,
  className,
  disabled,
}: ObjectFieldInputProps) {
  const { tx: i18n } = useLocale();
  const [open, setOpen] = useState(false);
  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];
  const textValue = typeof value === "string" ? value : "";
  // Lựa chọn đã ẩn chỉ còn hiện với khách hàng đang dùng giá trị đó.
  const options = (field.options ?? []).filter(
    (option) => option.active || selectedValues.includes(option.value),
  );

  if (field.type === "select") {
    return (
      <Select
        value={textValue || NO_SELECTION}
        disabled={disabled}
        onValueChange={(next) => onChange(next === NO_SELECTION ? "" : next)}
      >
        <SelectTrigger className={`w-full ${className ?? ""}`}>
          <SelectValue placeholder={i18n("Chọn")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_SELECTION} disabled={field.required}>
            {i18n("Chưa chọn")}
          </SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {i18n(option.label)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (field.type === "radio") {
    return (
      <div role="radiogroup" aria-label={i18n(field.label)} className="space-y-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <input
              type="radio"
              className="size-4 accent-primary"
              checked={textValue === option.value}
              disabled={disabled}
              onChange={() => onChange(option.value)}
            />
            {i18n(option.label)}
          </label>
        ))}
        {textValue && !field.required && !disabled && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            onClick={() => onChange("")}
          >
            {i18n("Bỏ chọn")}
          </Button>
        )}
      </div>
    );
  }

  if (field.type === "multi_select") {
    return (
      <div className="space-y-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <Checkbox
              checked={selectedValues.includes(option.value)}
              disabled={disabled}
              onCheckedChange={(checked) =>
                onChange(
                  checked
                    ? [...selectedValues, option.value]
                    : selectedValues.filter((item) => item !== option.value),
                )
              }
            />
            {i18n(option.label)}
          </label>
        ))}
      </div>
    );
  }

  if (field.type === "date") {
    const selected = textValue ? parseIsoDate(textValue) : undefined;
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className={`w-full justify-between font-normal ${className ?? ""}`}
          >
            {selected ? format(selected, DISPLAY_DATE) : i18n("Chọn ngày")}
            <CalendarIcon className="size-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            selected={selected}
            defaultMonth={selected}
            onSelect={(date) => {
              onChange(date ? format(date, ISO_DATE) : "");
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    );
  }

  const inputType =
    field.type === "phone" ? "tel" : field.type === "email" ? "email" : "text";

  return (
    <Input
      type={inputType}
      value={textValue}
      disabled={disabled}
      placeholder={i18n("Nhập {v0}", { v0: asText(field.label.toLowerCase()) })}
      className={className}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
    />
  );
}
