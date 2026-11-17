"use client";

import { useLocale } from "@/contexts/locale-context";
import { ComponentType } from "react";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

interface EmptyDataProps {
  icon: ComponentType<any>;
  title: string;
  description: string;
  buttonText?: string;
  onButtonClick?: () => void;
  showButton?: boolean;
  variant?: "default" | "outline";
  className?: string;
}

export function EmptyData({
  icon: Icon,
  title,
  description,
  buttonText,
  onButtonClick,
  showButton = true,
  variant = "outline",
  className = "",
}: EmptyDataProps) {
  const { tx: i18n } = useLocale();
  return (
    <Empty className={`border border-dashed ${className}`}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{i18n(title)}</EmptyTitle>
        <EmptyDescription>{i18n(description)}</EmptyDescription>
      </EmptyHeader>
      {showButton && buttonText && (
        <EmptyContent>
          <Button variant={variant} size="sm" onClick={onButtonClick}>
            {i18n(buttonText)}
          </Button>
        </EmptyContent>
      )}
    </Empty>
  );
}
