"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronsUpDown, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, type Path } from "react-hook-form";
import type { Customer } from "@/services/customer/service";
import {
  useCreateCustomer,
  useUpdateCustomer,
  useRemoveCustomerTag,
} from "@/hooks/customer/use-customer";
import { useGetObjectSchema } from "@/hooks/object-schema/use-object-schema";
import { useMe } from "@/hooks/user/use-me";
import {
  DEFAULT_CUSTOMER_SCHEMA,
  type CustomFieldValue,
} from "@/services/object-schema/service";
import { removeEmptyFields } from "@/utils/remove-field-empty";
import { ObjectFieldInput } from "./object-field-input";
import {
  CustomerFormValues,
  buildCustomerFormSchema,
  customerDefaultValues,
  metadataEntriesToRecord,
  metadataRecordToEntries,
} from "../utils/schema";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useGetTags } from "@/hooks/tag/use-tag-ticket";

const FIELD_CLASS =
  "h-9 rounded-md border-neutral-300 bg-background text-foreground shadow-none placeholder:text-neutral-400";

/** Chỉ giữ các trường đang hiện; trường đã ẩn không được gửi lên. */
function mergeCustomFields(
  defaults: Record<string, CustomFieldValue>,
  values?: Record<string, CustomFieldValue>,
) {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, empty]) => [
      key,
      values?.[key] ?? empty,
    ]),
  );
}

interface CustomerFormDialogProps {
  customer?: Customer | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CustomerFormDialog({
  customer,
  open: controlledOpen,
  onOpenChange,
}: CustomerFormDialogProps) {
  const { tx: i18n } = useLocale();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled =
    controlledOpen !== undefined && onOpenChange !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? onOpenChange : setInternalOpen;

  const isEditMode = !!customer;

  const createCustomerMutation = useCreateCustomer();
  const updateCustomerMutation = useUpdateCustomer();
  const removeCustomerTagMutation = useRemoveCustomerTag();

  const { data: currentUser } = useMe();

  const [tagPopoverOpen, setTagPopoverOpen] = useState(false);
  const [initialTagIds, setInitialTagIds] = useState<string[]>([]);

  const { data: objectSchema } = useGetObjectSchema(
    "customer",
    customer?.tenant_id || currentUser?.tenant_id,
  );
  const { sections, fields: schemaFields } =
    objectSchema ?? DEFAULT_CUSTOMER_SCHEMA;
  const activeFields = useMemo(
    () => schemaFields.filter((field) => field.active),
    [schemaFields],
  );
  const customFieldDefaults = useMemo(
    () =>
      Object.fromEntries(
        activeFields
          .filter((field) => !field.system)
          .map((field) => [field.key, field.type === "multi_select" ? [] : ""]),
      ) as Record<string, CustomFieldValue>,
    [activeFields],
  );
  const formSchema = useMemo(
    () => buildCustomerFormSchema(schemaFields),
    [schemaFields],
  );
  const hasLegacyMetadata =
    isEditMode && Object.keys(customer?.meta_data ?? {}).length > 0;

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: customerDefaultValues,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "metadata_entries",
  });

  useEffect(() => {
    if (currentUser?.tenant_id && !isEditMode && open) {
      form.setValue("tenant_id", currentUser.tenant_id);
    }
  }, [currentUser, form, isEditMode, open]);

  useEffect(() => {
    const customFields = mergeCustomFields(
      customFieldDefaults,
      customer?.custom_fields,
    );
    if (customer && open) {
      const formData: CustomerFormValues = {
        id: customer.id,
        name: customer.name,
        email: customer.email ?? "",
        phone: customer.phone ?? "",
        tenant_id: customer.tenant_id,
        tag_ids: customer.tag_ids ?? [],
        custom_fields: customFields,
        metadata_entries: metadataRecordToEntries(customer.meta_data),
      };
      form.reset(formData);
      setInitialTagIds(customer.tag_ids ?? []);
    } else if (!customer && open) {
      form.reset({
        ...customerDefaultValues,
        tenant_id: currentUser?.tenant_id || "",
        custom_fields: customFields,
      });
      setInitialTagIds([]);
    }
  }, [customer, open, form, currentUser, customFieldDefaults]);

  function onSubmit(data: CustomerFormValues) {
    const { id, metadata_entries, custom_fields, ...rest } = data;
    const payload = {
      ...removeEmptyFields(rest),
      name: rest.name,
      custom_fields: mergeCustomFields(customFieldDefaults, custom_fields),
      ...(hasLegacyMetadata
        ? { meta_data: metadataEntriesToRecord(metadata_entries) }
        : {}),
    };

    if (isEditMode && (customer?.id || id)) {
      const targetId = customer?.id || id!;
      updateCustomerMutation.mutate(
        {
          id: targetId,
          data: payload,
        },
        {
          onSuccess: (res) => {
            if (res.status_code >= 400) return;
            form.reset();
            setOpen(false);
          },
        },
      );
    } else {
      createCustomerMutation.mutate(payload, {
        onSuccess: (res) => {
          if (res.status_code >= 400) return;
          form.reset({
            ...customerDefaultValues,
            tenant_id: currentUser?.tenant_id || "",
          });
          setOpen(false);
        },
      });
    }
  }

  const { data: tagCustomerData } = useGetTags({
    tag_type: "customer",
  });
  const availableTags = tagCustomerData?.data.tags ?? [];
  const isPending = isEditMode
    ? updateCustomerMutation.isPending
    : createCustomerMutation.isPending;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <SheetTrigger asChild>
          <Button className="cursor-pointer">
            <Plus className="size-4" />
            {i18n("Thêm khách hàng")}
          </Button>
        </SheetTrigger>
      )}
      <SheetContent
        side="right"
        className="gap-0 bg-background p-0 shadow-none sm:max-w-xl"
      >
        <SheetHeader className="border-b border-neutral-200 px-4 py-4 text-left">
          <SheetTitle className="text-foreground">
            {isEditMode ? i18n("Sửa khách hàng") : i18n("Thêm khách hàng")}
          </SheetTitle>
          <SheetDescription className="text-neutral-600">
            {isEditMode
              ? i18n("Cập nhật thông tin khách hàng.")
              : i18n("Tạo khách hàng mới theo cấu trúc thông tin của doanh nghiệp.")}
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {sections.map((section) => {
                const sectionFields = activeFields.filter(
                  (field) => field.section_id === section.id,
                );
                if (!sectionFields.length) return null;

                return (
                  <section key={section.id} className="space-y-3">
                    {sections.length > 1 && (
                      <h3 className="text-sm font-medium text-foreground">
                        {i18n(section.title)}
                      </h3>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                      {sectionFields.map((schemaField) => (
                        <FormField
                          key={schemaField.key}
                          control={form.control}
                          name={
                            (schemaField.system
                              ? schemaField.key
                              : `custom_fields.${schemaField.key}`) as Path<CustomerFormValues>
                          }
                          render={({ field }) => (
                            <FormItem
                              className={
                                schemaField.width === "half" ? "" : "col-span-2"
                              }
                            >
                              <FormLabel className="text-foreground">
                                {i18n(schemaField.label)}
                                {schemaField.required && (
                                  <span className="text-destructive">*</span>
                                )}
                              </FormLabel>
                              <FormControl>
                                <ObjectFieldInput
                                  field={schemaField}
                                  value={
                                    (field.value as CustomFieldValue) ?? ""
                                  }
                                  onChange={field.onChange}
                                  onBlur={field.onBlur}
                                  className={FIELD_CLASS}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
              <FormField
                control={form.control}
                name="tag_ids"
                render={({ field }) => {
                  const selectedIds: string[] = field.value ?? [];

                  return (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-foreground">Tags</FormLabel>

                      <Popover
                        open={tagPopoverOpen}
                        onOpenChange={setTagPopoverOpen}
                      >
                        <div className="w-full">
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                type="button"
                                className="w-full justify-between border-neutral-300 bg-background font-normal text-foreground shadow-none"
                              >
                                {selectedIds.length === 0
                                  ? i18n("Chọn tag")
                                  : i18n("{length} tag đã chọn", { length: asText(selectedIds.length) })}
                                <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                        </div>

                        <PopoverContent
                          align="start"
                          sideOffset={4}
                          className="w-(--radix-popover-trigger-width) p-0"
                        >
                          <Command>
                            <CommandInput placeholder={i18n("Tìm tag...")} />

                            <CommandList className="max-h-[250px] overflow-y-auto">
                              <CommandEmpty>{i18n("Không tìm thấy tag.")}</CommandEmpty>

                              <CommandGroup>
                                {availableTags.map((tag) => {
                                  const isSelected = selectedIds.includes(
                                    tag.id,
                                  );

                                  return (
                                    <CommandItem
                                      key={tag.id}
                                      value={tag.name}
                                      onSelect={() => {
                                        if (
                                          isEditMode &&
                                          customer?.id &&
                                          isSelected &&
                                          initialTagIds.includes(tag.id)
                                        ) {
                                          removeCustomerTagMutation.mutate(
                                            {
                                              customerId: customer.id,
                                              tagIds: [tag.id],
                                            },
                                            {
                                              onSuccess: () => {
                                                setInitialTagIds((prev) =>
                                                  prev.filter(
                                                    (id) => id !== tag.id,
                                                  ),
                                                );
                                              },
                                            },
                                          );
                                        }

                                        const next = isSelected
                                          ? selectedIds.filter(
                                              (id) => id !== tag.id,
                                            )
                                          : [...selectedIds, tag.id];

                                        field.onChange(next);
                                      }}
                                      className="cursor-pointer"
                                    >
                                      <Check
                                        className={`mr-2 h-4 w-4 ${
                                          isSelected
                                            ? "opacity-100"
                                            : "opacity-0"
                                        }`}
                                      />
                                      {tag.name}
                                    </CommandItem>
                                  );
                                })}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      {selectedIds.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {selectedIds.map((tagId) => {
                            const tag = availableTags.find(
                              (t) => t.id === tagId,
                            );
                            if (!tag) return null;

                            const handleRemove = () => {
                              const next = selectedIds.filter(
                                (id) => id !== tagId,
                              );

                              if (
                                isEditMode &&
                                customer?.id &&
                                initialTagIds.includes(tagId)
                              ) {
                                removeCustomerTagMutation.mutate(
                                  {
                                    customerId: customer.id,
                                    tagIds: [tagId],
                                  },
                                  {
                                    onSuccess: () => {
                                      setInitialTagIds((prev) =>
                                        prev.filter((id) => id !== tagId),
                                      );
                                    },
                                  },
                                );
                              }

                              field.onChange(next);
                            };

                            return (
                              <Badge
                                key={tagId}
                                variant="secondary"
                                style={
                                  tag.color
                                    ? {
                                        backgroundColor: tag.color,
                                        borderColor: tag.color,
                                        color: "#ffffff",
                                      }
                                    : undefined
                                }
                                className="flex items-center gap-1 pr-1.5"
                              >
                                <span>{tag.name}</span>
                                {isEditMode && (
                                  <button
                                    type="button"
                                    onClick={handleRemove}
                                    className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] leading-none hover:bg-black/30"
                                  >
                                    ×
                                  </button>
                                )}
                              </Badge>
                            );
                          })}
                        </div>
                      )}

                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              {hasLegacyMetadata && (
                <section className="space-y-3">
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium text-foreground">
                      {i18n("Thông tin bổ sung cũ")}
                    </h3>
                    <p className="text-xs text-neutral-600">
                      {i18n("Dữ liệu nhập tự do trước đây của khách hàng này.")}
                    </p>
                  </div>
                  <div className="grid grid-cols-[3fr_7fr_auto] items-center gap-2 text-xs font-medium text-neutral-600">
                    <span>{i18n("Trường thông tin")}</span>
                    <span>{i18n("Giá trị")}</span>
                    <span className="w-8" />
                  </div>
                  {fields.map((item, index) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-[3fr_7fr_auto] items-start gap-2"
                    >
                      <FormField
                        control={form.control}
                        name={`metadata_entries.${index}.key`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder={i18n("Ví dụ: Nghể nghiệp")}
                                className={FIELD_CLASS}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`metadata_entries.${index}.value`}
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder={i18n("Ví dụ: Lập trình viên")}
                                className={FIELD_CLASS}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 text-neutral-500 hover:text-destructive"
                        onClick={() => {
                          if (fields.length === 1) {
                            form.setValue("metadata_entries", [
                              { key: "", value: "" },
                            ]);
                            return;
                          }
                          remove(index);
                        }}
                        aria-label={i18n("Xóa trường")}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-neutral-300 bg-background shadow-none"
                    onClick={() => append({ key: "", value: "" })}
                  >
                    <Plus className="size-4" />
                    {i18n("Thêm trường")}
                  </Button>
                  {form.formState.errors.metadata_entries?.message ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.metadata_entries.message}
                    </p>
                  ) : null}
                </section>
              )}
            </div>

            <SheetFooter className="mt-0 flex-row justify-end border-t border-neutral-200">
              <SheetClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="border-neutral-300 bg-background shadow-none"
                >
                  {i18n("Hủy")}
                </Button>
              </SheetClose>
              <Button type="submit" disabled={isPending}>
                {isEditMode
                  ? isPending
                    ? i18n("Đang cập nhật...")
                    : i18n("Cập nhật")
                  : isPending
                    ? i18n("Đang lưu...")
                    : i18n("Lưu")}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
