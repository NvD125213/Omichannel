"use client";

import { useEffect, useState } from "react";
import { waitText } from "./queue-meta";

/** Thời gian đã chờ, tự cập nhật mỗi 20 giây. Chỉ hiện sau khi mount để không lệch hydration giữa máy chủ và trình duyệt. */
export function WaitTime({ since }: { since: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span className="tabular-nums">
      {now === null ? "" : waitText(since, now)}
    </span>
  );
}
