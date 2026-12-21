"use client";


import { useLocale } from "@/contexts/locale-context";
import React from "react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";

/** Thanh lọc gắn nút của nó vào đây để không chiếm một cột riêng. */
export const PAGE_TOOLBAR_SLOT_ID = "page-toolbar-slot";

type BreadcrumbItemType = {
  label: string;
  href?: string;
  icon?: ReactNode;
};

type AppBreadcrumbProps = {
  items: BreadcrumbItemType[];
};

export function AppBreadcrumb({ items }: AppBreadcrumbProps) {
  const { tx: i18n } = useLocale();
  // Lấy link trước link hiện tại (item trước item cuối cùng)
  const previousItem = items.length > 1 ? items[items.length - 2] : null;
  const backHref = previousItem?.href ?? "#";

  return (
    // Điện thoại: đường dẫn một dòng, cụm nút bên phải xuống dòng riêng thay vì ép nhau (trước đây chữ bị bẻ dọc)
    <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <Breadcrumb className="min-w-0 max-w-full">
        <BreadcrumbList className="flex-nowrap">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;

            return (
              <React.Fragment key={index}>
                <BreadcrumbItem className={isLast ? "min-w-0" : "shrink-0"}>
                  {isLast ? (
                    <BreadcrumbPage className="flex min-w-0 items-center gap-1">
                      {item.icon && (
                        <span className="text-muted-foreground shrink-0">
                          {item.icon}
                        </span>
                      )}
                      <span className="truncate">{i18n(item.label)}</span>
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link
                        href={item.href ?? "#"}
                        className="flex items-center gap-1 whitespace-nowrap"
                      >
                        {item.icon && (
                          <span className="text-muted-foreground">
                            {item.icon}
                          </span>
                        )}
                        {i18n(item.label)}
                      </Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>

                {!isLast && (
                  <BreadcrumbSeparator className="size-4 text-muted-foreground" />
                )}
              </React.Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>

      <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
        <div id={PAGE_TOOLBAR_SLOT_ID} className="flex flex-wrap items-center gap-2" />
        {previousItem && (
          <Button variant="ghost" size="sm" asChild>
            <Link
              href={backHref}
              className="flex items-center gap-1.5"
              aria-label={i18n("Quay lại")}
            >
              <ArrowLeft className="size-4" />
              <span className="max-sm:sr-only">{i18n("Quay lại")}</span>
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
