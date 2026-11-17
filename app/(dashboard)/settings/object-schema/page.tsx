"use client";


import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { ProtectedRoute } from "@/components/protected-route";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { ObjectSchemaEditor } from "@/features/settings/object-schema/components/object-schema-editor";
import { useGetObjectSchema } from "@/hooks/object-schema/use-object-schema";
import { useMe } from "@/hooks/user/use-me";

function ObjectSchemaContent() {
  const { tx: i18n } = useLocale();
  const { data: user } = useMe();
  const { data: schema, isLoading } = useGetObjectSchema(
    "customer",
    user?.tenant_id,
  );

  return (
    <ContentSection
      title={i18n("Cấu trúc thông tin khách hàng")}
      desc="Thêm trường, sắp xếp bố cục và chọn trường dùng để tìm kiếm. Áp dụng cho tất cả khách hàng của doanh nghiệp."
      innerClassName="lg:max-w-none"
    >
      {schema ? (
        <ObjectSchemaEditor key={schema.version} schema={schema} />
      ) : isLoading || !user ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <p className="text-muted-foreground text-sm">
          {i18n("Không tải được cấu hình. Tài khoản cần thuộc một doanh nghiệp và có quyền xem khách hàng.")}
        </p>
      )}
    </ContentSection>
  );
}

export default function ObjectSchemaPage() {
  return (
    <ProtectedRoute
      requiredPermissions={[PERMISSIONS.MANAGE_OBJECT_SCHEMAS]}
    >
      <ObjectSchemaContent />
    </ProtectedRoute>
  );
}
