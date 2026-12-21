"use client";


import { useLocale } from "@/contexts/locale-context";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  ticketTagDefaultValues,
  ticketTagFormSchema,
  type TicketTagFormValues,
  type TicketTag,
} from "../utils/schema";
import { useCreateTag, useUpdateTag } from "@/hooks/tag/use-tag-ticket";
import { useMe } from "@/hooks/user/use-me";
import { removeEmptyFields } from "@/utils/remove-field-empty";
import { Sketch } from "@uiw/react-color";

interface TagFormDialogProps {
  tag?: TicketTag | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  tagType?: "ticket" | "customer";
}

export function TagFormDialog({
  tag,
  open: controlledOpen,
  onOpenChange,
  tagType = "ticket",
}: TagFormDialogProps) {
  const { tx: i18n } = useLocale();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled =
    controlledOpen !== undefined && onOpenChange !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? onOpenChange : setInternalOpen;

  const isEditMode = !!tag;

  const createTagMutation = useCreateTag();
  const updateTagMutation = useUpdateTag();

  const { data: currentUser } = useMe();

  const form = useForm<TicketTagFormValues>({
    resolver: zodResolver(ticketTagFormSchema),
    defaultValues: ticketTagDefaultValues as TicketTagFormValues,
  });

  useEffect(() => {
    if (tag && open) {
      form.reset({
        id: tag.id,
        name: tag.name,
        description: tag.description,
        tenant_id: tag.tenant_id,
        color: tag.color,
        type: tag.type,
      });
    } else if (!tag && open) {
      form.reset({
        ...ticketTagDefaultValues,
        tenant_id: currentUser?.tenant_id || "",
        type: tagType,
      });
    }
  }, [tag, open, form, currentUser, tagType]);

  function onSubmit(data: TicketTagFormValues) {
    const payload = removeEmptyFields({
      ...data,
      type: tagType,
    }) as TicketTagFormValues;

    if (isEditMode && tag?.id) {
      updateTagMutation.mutate(
        { id: tag.id, payload },
        {
          onSuccess: () => {
            form.reset();
            setOpen(false);
          },
        },
      );
    } else {
      createTagMutation.mutate(payload, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
        },
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button className="cursor-pointer">
            <Plus className="size-4" />
            {i18n("Thêm Tag")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? i18n("Sửa Tag") : i18n("Thêm Tag")}</DialogTitle>
          <DialogDescription>
            {isEditMode
              ? i18n("Cập nhật thông tin tag. Nhấn lưu khi hoàn tất.")
              : i18n("Tạo tag mới. Nhấn lưu khi hoàn tất.")}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Tên Tag")}</FormLabel>
                    <FormControl>
                      <Input placeholder={i18n("Nhập tên tag")} {...field} />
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
                      <Input placeholder={i18n("Nhập mô tả")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Màu sắc")}</FormLabel>
                    <FormControl>
                      <div className="w-full">
                        <Sketch
                          color={field.value}
                          onChange={(color) => {
                            field.onChange(color.hex);
                          }}
                          style={{ width: "100%", boxShadow: "none" }}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="submit"
                className="cursor-pointer"
                disabled={
                  isEditMode
                    ? updateTagMutation.isPending
                    : createTagMutation.isPending
                }
              >
                {isEditMode
                  ? updateTagMutation.isPending
                    ? i18n("Đang cập nhật...")
                    : i18n("Cập nhật Tag")
                  : createTagMutation.isPending
                    ? i18n("Đang lưu...")
                    : i18n("Lưu Tag")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
