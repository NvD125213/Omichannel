import ResetPassword2 from "@/features/auth/components/reset-password-2";
import type { Metadata } from "next";
import { Suspense } from "react";

// URL chứa token nên không được gửi đi qua header Referer
export const metadata: Metadata = { referrer: "no-referrer" };

export default function ResetPassword2Page() {
  return (
    <Suspense>
      <ResetPassword2 />
    </Suspense>
  );
}
