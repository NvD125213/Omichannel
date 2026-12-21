"use client";


import { useLocale } from "@/contexts/locale-context";
import React, { useEffect } from "react";
import { Check, ChevronsUpDown, X, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useListUser } from "@/hooks/user/use-list-user";
import { TicketCustomerSelect } from "./ticket-customer-select";
import { useGetTicketTemplates } from "@/hooks/ticket/ticket-templates/use-ticket-templates";
import { useGetSlas } from "@/hooks/ticket/ticket-slas/use-ticket-sla";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGetTags } from "@/hooks/tag/use-tag-ticket";
import {
  useCreateTicket,
  useUpdateTicket,
} from "@/hooks/ticket/ticket-list/use-ticket-list";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ticketDefaultValues,
  ticketFormSchema,
  type Ticket,
  type TicketFormValues,
} from "../utils/ticket-schema";

const priorities = [
  { value: "low", label: "Thấp", color: "bg-gray-400" },
  { value: "medium", label: "Trung bình", color: "bg-blue-400" },
  { value: "high", label: "Cao", color: "bg-yellow-400" },
  { value: "urgent", label: "Khẩn cấp", color: "bg-orange-500" },
  { value: "critical", label: "Nghiêm trọng", color: "bg-red-500" },
];

interface TicketFormProps {
  ticket?: Ticket | null;
  selectedFlowId?: string;
  selectedStepId?: string;
  originalFlowId?: string; // Not used anymore - flow is locked in edit mode
  onSuccess?: () => void;
}

const AUTO_SLA = "__auto__";

export default function TicketForm({
  ticket,
  selectedFlowId,
  selectedStepId,
  onSuccess,
}: TicketFormProps) {
  const { tx: i18n } = useLocale();
  const isEditMode = !!ticket;

  const createTicketMutation = useCreateTicket();
  const { data: slasData } = useGetSlas({ is_active: true, page_size: 100 });
  const updateTicketMutation = useUpdateTicket();

  const [openAssignee, setOpenAssignee] = React.useState(false);
  const [openTemplate, setOpenTemplate] = React.useState(false);
  const [openTags, setOpenTags] = React.useState(false);
  const [extensionFields, setExtensionFields] = React.useState<
    Array<{ key: string; value: string }>
  >([]);

  // Fetch data using hooks
  const { data: usersData, isLoading: isLoadingUsers } = useListUser({
    page: 1,
    page_size: 10,
  });
  const { data: templatesData, isLoading: isLoadingTemplates } =
    useGetTicketTemplates({ page: 1, page_size: 100 });
  const { data: tagsData, isLoading: isLoadingTags } = useGetTags({
    page: 1,
    page_size: 10,
  });

  const users = usersData?.data.items || [];
  const templates = templatesData?.data.templates || [];
  const availableTags = tagsData?.data.tags || [];

  const form = useForm<TicketFormValues>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: ticketDefaultValues,
  });

  // Populate form when in edit mode
  useEffect(() => {
    if (ticket && isEditMode) {
      // Convert extension_data array to object for form
      const extensionDataObj: Record<string, string> = {};
      if (Array.isArray(ticket.extension_data)) {
        ticket.extension_data.forEach((item) => {
          if (item.key) {
            extensionDataObj[item.key] = item.value || "";
          }
        });
      }

      // Set extension fields for UI
      const fields = Object.entries(extensionDataObj).map(([key, value]) => ({
        key,
        value,
      }));
      setExtensionFields(fields);

      // Extract tag IDs from tags array
      const tagIds = ticket.tags?.map((tag) => tag.id || "") || [];

      const formData = {
        id: ticket.id,
        title: ticket.title,
        description: ticket.description || "",
        assigned_to: ticket.assigned_to || "",
        template_id: ticket.template_id || "",
        sla_id: ticket.sla_id || "",
        priority: ticket.priority || "",
        tag_ids: tagIds,
        extension_data: extensionDataObj,
      };

      form.reset(formData);

      // Explicitly set priority value after reset to ensure it's applied
      setTimeout(() => {
        if (ticket.priority) {
          form.setValue("priority", ticket.priority, { shouldValidate: true });
        }
      }, 0);
    } else if (!ticket) {
      form.reset(ticketDefaultValues);
      setExtensionFields([]);
    }
  }, [ticket, isEditMode, form]);

  const addExtensionField = () => {
    setExtensionFields([...extensionFields, { key: "", value: "" }]);
  };

  const removeExtensionField = (index: number) => {
    const newFields = extensionFields.filter((_, i) => i !== index);
    setExtensionFields(newFields);

    // Update form data
    const extensionDataObj: Record<string, string> = {};
    newFields.forEach((field) => {
      if (field.key) {
        extensionDataObj[field.key] = field.value;
      }
    });
    form.setValue("extension_data", extensionDataObj);
  };

  const updateExtensionField = (
    index: number,
    field: "key" | "value",
    value: string,
  ) => {
    const newFields = [...extensionFields];
    newFields[index] = {
      ...newFields[index],
      [field]: value,
    };
    setExtensionFields(newFields);

    // Update form data
    const extensionDataObj: Record<string, string> = {};
    newFields.forEach((f) => {
      if (f.key) {
        extensionDataObj[f.key] = f.value;
      }
    });
    form.setValue("extension_data", extensionDataObj);
  };

  const toggleTag = (tagId: string) => {
    const currentTags = form.getValues("tag_ids") || [];
    const isSelected = currentTags.includes(tagId);
    const newTags = isSelected
      ? currentTags.filter((id) => id !== tagId)
      : [...currentTags, tagId];
    form.setValue("tag_ids", newTags);
  };

  function onSubmit(values: TicketFormValues) {
    // Không chọn SLA thì bỏ trường để backend tự chọn theo mẫu hoặc mức ưu tiên
    const { sla_id, ...rest } = values;
    const data = sla_id ? values : rest;

    if (isEditMode && ticket?.id) {
      // Flow is locked in edit mode, just update ticket data
      updateTicketMutation.mutate(
        {
          id: ticket.id,
          payload: data as any,
        },
        {
          onSuccess: () => {
            onSuccess?.();
          },
        },
      );
    } else {
      // ✨ Inject flow_id into payload if selectedFlowId is provided
      const createPayload = {
        ...data,
        ...(selectedFlowId && { flow_id: selectedFlowId }),
      };

      createTicketMutation.mutate(createPayload as any, {
        onSuccess: (response: any) => {
          if (response?.status_code >= 400) return;
          form.reset();
          setExtensionFields([]);
          onSuccess?.();
        },
      });
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, (errors) => {
          console.error("❌ Form validation failed:", errors);
          console.log("📋 Current form values:", form.getValues());
        })}
        className="space-y-6"
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{i18n("Tiêu đề")}</FormLabel>
              <FormControl>
                <Input placeholder={i18n("Nhập tiêu đề ticket")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="priority"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{i18n("Mức độ ưu tiên")}</FormLabel>

              <FormControl>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 w-full">
                  {priorities.map((p) => {
                    const isActive = field.value === p.value;

                    return (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => field.onChange(p.value)}
                        className={`
                  h-10 w-full rounded-md border
                  flex items-center justify-center gap-2
                  text-sm font-medium
                  transition duration-150 ease-in-out
                  ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary hover:brightness-110"
                      : "bg-background hover:bg-primary hover:text-primary-foreground hover:brightness-110"
                  }
                `}
                      >
                        <span
                          className={`
                          relative
                          w-2 h-2 rounded-full
                          ${p.color}
                          transition
                          ${isActive ? "ring-offset-2 ring-primary" : ""}
                        `}
                        />
                        {i18n(p.label)}
                      </button>
                    );
                  })}
                </div>
              </FormControl>

              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{i18n("Mô tả")}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={i18n("Mô tả chi tiết vấn đề")}
                  rows={4}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {!isEditMode && (
          <FormField
            control={form.control}
            name="customer_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{i18n("Khách hàng")}</FormLabel>
                <TicketCustomerSelect
                  value={field.value}
                  onChange={field.onChange}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="assigned_to"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{i18n("Người được giao")}</FormLabel>
              <Popover open={openAssignee} onOpenChange={setOpenAssignee}>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between"
                      disabled={isLoadingUsers}
                    >
                      {isLoadingUsers ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {i18n("Đang tải...")}
                        </span>
                      ) : field.value ? (
                        users.find((user: any) => user.id === field.value)
                          ?.username || i18n("Chọn người...")
                      ) : (
                        i18n("Chọn người...")
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                  <Command>
                    <CommandInput placeholder={i18n("Tìm người...")} />
                    <CommandEmpty>{i18n("Không tìm thấy.")}</CommandEmpty>
                    <CommandGroup>
                      {users.map((user: any) => {
                        const isSelected = field.value === user.id;
                        return (
                          <CommandItem
                            key={user.id}
                            value={user.username}
                            onSelect={() => {
                              field.onChange(user.id);
                              setOpenAssignee(false);
                            }}
                            className="gap-2"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                isSelected
                                  ? "border-primary"
                                  : "border-muted-foreground/40"
                              }`}
                              aria-hidden
                            >
                              {isSelected && (
                                <span className="h-2 w-2 rounded-full bg-primary" />
                              )}
                            </span>
                            <span className="truncate">{user.username}</span>
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="sla_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>SLA</FormLabel>
              <Select
                value={field.value || AUTO_SLA}
                onValueChange={(value) =>
                  field.onChange(value === AUTO_SLA ? "" : value)
                }
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={AUTO_SLA}>
                    {i18n("Tự động theo mẫu hoặc mức ưu tiên")}
                  </SelectItem>
                  {(slasData?.data?.slas ?? []).map((sla) => (
                    <SelectItem key={sla.id} value={sla.id}>
                      {sla.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="template_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Template</FormLabel>
              <Popover open={openTemplate} onOpenChange={setOpenTemplate}>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between"
                      disabled={isLoadingTemplates}
                    >
                      {isLoadingTemplates ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {i18n("Đang tải...")}
                        </span>
                      ) : field.value ? (
                        templates.find((t) => t.id === field.value)?.name ||
                        i18n("Chọn template...")
                      ) : (
                        i18n("Chọn template...")
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                  <Command>
                    <CommandInput placeholder={i18n("Tìm template...")} />
                    <CommandEmpty>{i18n("Không tìm thấy.")}</CommandEmpty>
                    <CommandGroup>
                      {templates.map((template) => {
                        const isSelected = field.value === template.id;
                        return (
                          <CommandItem
                            key={template.id}
                            value={template.name}
                            onSelect={() => {
                              field.onChange(template.id);
                              setOpenTemplate(false);
                            }}
                            className="gap-2"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                isSelected
                                  ? "border-primary"
                                  : "border-muted-foreground/40"
                              }`}
                              aria-hidden
                            >
                              {isSelected && (
                                <span className="h-2 w-2 rounded-full bg-primary" />
                              )}
                            </span>
                            <span className="truncate">{template.name}</span>
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tag_ids"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tag</FormLabel>
              <Popover open={openTags} onOpenChange={setOpenTags}>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant="outline"
                      className="w-full justify-start min-h-10"
                      disabled={isLoadingTags}
                    >
                      {isLoadingTags ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {i18n("Đang tải...")}
                        </span>
                      ) : field.value && field.value.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {field.value.map((tagId) => {
                            const tag = availableTags.find(
                              (t) => t.id === tagId,
                            );
                            return (
                              <Badge
                                key={tagId}
                                variant="secondary"
                                className="text-xs"
                                style={{
                                  backgroundColor: tag?.color || undefined,
                                  color: tag?.color ? "#fff" : undefined,
                                }}
                              >
                                {tag?.name}
                              </Badge>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">
                          {i18n("Chọn tag...")}
                        </span>
                      )}
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                  <Command>
                    <CommandInput placeholder={i18n("Tìm tag...")} />
                    <CommandEmpty>{i18n("Không tìm thấy.")}</CommandEmpty>
                    <CommandGroup>
                      {availableTags.map((tag) => (
                        <CommandItem
                          key={tag.id}
                          value={tag.name}
                          onSelect={() => toggleTag(tag.id)}
                        >
                          <Check
                            className={`mr-2 h-4 w-4 ${
                              field.value?.includes(tag.id)
                                ? "opacity-100"
                                : "opacity-0"
                            }`}
                          />
                          <div
                            className="mr-2 h-2 w-2 rounded-full"
                            style={{ backgroundColor: tag.color || "gray" }}
                          />
                          {tag.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex gap-3 pt-4">
          <Button
            type="submit"
            className="flex-1"
            disabled={
              isEditMode
                ? updateTicketMutation.isPending
                : createTicketMutation.isPending
            }
          >
            {isEditMode
              ? updateTicketMutation.isPending
                ? i18n("Đang cập nhật...")
                : i18n("Cập nhật Ticket")
              : createTicketMutation.isPending
                ? i18n("Đang tạo...")
                : i18n("Tạo Ticket")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
