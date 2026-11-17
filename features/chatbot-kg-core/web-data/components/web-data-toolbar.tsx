"use client";


import { useLocale } from "@/contexts/locale-context";
import { PermissionGuard } from "@/components/permission-guard";
import { PERMISSIONS } from "@/constants/permission";
import { ArrowLeft, Plus, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface WebDataToolbarProps {
  title?: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  linkIcon?: "plus" | "arrow-left";
}

const controlClass =
  "h-8 cursor-pointer rounded-lg text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground/80";

export function WebDataToolbar({
  title = "Web Data",
  description = "Theo dõi và quản lý các trang web đã crawl cho agent",
  href,
  linkLabel,
  linkIcon = "plus",
}: WebDataToolbarProps) {
  const { tx: i18n } = useLocale();
  const LinkIcon = linkIcon === "arrow-left" ? ArrowLeft : Plus;
  const resolvedLinkLabel =
    linkLabel ??
    (linkIcon === "arrow-left" ? "Quay lại danh sách" : "Dữ liệu web mới");

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-foreground/90">
          {i18n(title)}
        </h2>
        {i18n(description) ? (
          <p className="max-w-lg text-sm leading-relaxed text-muted-foreground/80">
            {i18n(description)}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={controlClass}
        >
          <SlidersHorizontal className="size-4" />
          {i18n("Lọc")}
        </Button>

        {href ? (
          <PermissionGuard permission={PERMISSIONS.MANAGE_KG_RESOURCES}>
<Button
            type="button"
            size="sm"
            className="h-8 cursor-pointer rounded-lg"
            asChild
          >
            <Link href={href} className="inline-flex items-center gap-2">
              <LinkIcon className="size-4" />
              {i18n(resolvedLinkLabel)}
            </Link>
          </Button>
</PermissionGuard>
        ) : null}
      </div>
    </div>
  );
}
