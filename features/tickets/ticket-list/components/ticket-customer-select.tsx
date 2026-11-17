"use client";


import { useLocale } from "@/contexts/locale-context";
import { ChevronsUpDown, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useGetCustomers } from "@/hooks/customer/use-customer";

export function TicketCustomerSelect({
  value,
  onChange,
}: {
  value?: string;
  onChange: (customerId: string | undefined) => void;
}) {
  const { tx: i18n } = useLocale();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedName, setSelectedName] = useState("");
  const { data } = useGetCustomers({
    search: search.trim() || undefined,
    page_size: 10,
  });
  const customers = data?.data.items ?? [];

  return (
    <div className="flex items-center gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="min-w-0 flex-1 justify-between font-normal"
          >
            <span className="truncate">
              {value ? selectedName : i18n("Chọn khách hàng")}
            </span>
            <ChevronsUpDown className="size-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 space-y-2 p-2">
          <Input
            value={search}
            placeholder={i18n("Tìm theo tên, số điện thoại, email")}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="max-h-56 overflow-y-auto">
            {customers.map((customer) => (
              <button
                key={customer.id}
                type="button"
                className="hover:bg-muted w-full rounded-md px-2 py-1.5 text-left"
                onClick={() => {
                  onChange(customer.id);
                  setSelectedName(customer.name);
                  setOpen(false);
                }}
              >
                <p className="truncate text-sm font-medium">{customer.name}</p>
                <p className="text-muted-foreground truncate text-xs">
                  {customer.phone || customer.email}
                </p>
              </button>
            ))}
            {customers.length === 0 && (
              <p className="text-muted-foreground py-3 text-center text-sm">
                {i18n("Không tìm thấy khách hàng")}
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={i18n("Bỏ chọn khách hàng")}
          onClick={() => onChange(undefined)}
        >
          <X className="size-4" />
        </Button>
      )}
    </div>
  );
}
