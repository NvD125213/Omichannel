import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import {
  objectSchemaService,
  type ObjectType,
  type UpdateObjectSchemaRequest,
} from "@/services/object-schema/service";

export const useGetObjectSchema = (
  objectType: ObjectType,
  tenantId?: string | null,
) => {
  return useQuery({
    queryKey: ["object-schema", objectType, tenantId],
    queryFn: () =>
      objectSchemaService.getObjectSchema(objectType, tenantId ?? undefined),
    enabled: !!tenantId,
    select: (res) => res.data,
  });
};

export const useUpdateObjectSchema = (objectType: ObjectType) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateObjectSchemaRequest) =>
      objectSchemaService.updateObjectSchema(objectType, data),
    onSuccess: (res) => {
      toastApiMutation(
        res,
        "Đã lưu cấu hình thông tin",
        "Có lỗi xảy ra khi lưu cấu hình",
      );
      queryClient.invalidateQueries({
        queryKey: ["object-schema", objectType],
      });
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || "Có lỗi xảy ra khi lưu cấu hình",
      );
    },
  });
};
