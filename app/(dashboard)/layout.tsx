import AppSidebar from "@/components/app-sidebar";
import { ChatUnreadSync } from "@/components/chat-unread-sync";
import { AppearanceBootScript } from "@/components/appearance-boot-script";
import { AppearanceStyle } from "@/components/appearance-style";
import { CGVCallSDKProvider } from "@/components/cgv-call-sdk-provider";
import { DashboardHeader } from "@/components/dashboard-header";
import { DashboardPermissionGate } from "@/components/dashboard-permission-gate";
import { IncomingCallPopup } from "@/features/call-logs/components/incoming-call-popup";
import { ProtectedRoute } from "@/components/protected-route";
import { TenantViewBanner } from "@/components/tenant-view-banner";
import { SidebarResponsiveDefault } from "@/components/sidebar-responsive-default";
import { AppSidebarProvider } from "@/components/app-sidebar-provider";
import { KeyboardShortcuts } from "@/components/shortcuts/keyboard-shortcuts";
import { SidebarInset } from "@/components/ui/sidebar";
import { SidebarConfigProvider } from "@/contexts/sidebar-context";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Chèn màu giao diện đã chọn; đặt ngoài ProtectedRoute để màn hình chờ đăng nhập cũng đúng màu */}
      <AppearanceStyle />
      <AppearanceBootScript />
      <ProtectedRoute>
        <CGVCallSDKProvider>
          <SidebarConfigProvider>
            <AppSidebarProvider>
              <KeyboardShortcuts />
              <SidebarResponsiveDefault />
              <AppSidebar />
              <SidebarInset>
                <TenantViewBanner />
                <Suspense>
                  <ChatUnreadSync />
                  <DashboardHeader />
                </Suspense>
                <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 has-data-dashboard-inset-flush:p-0">
                  <DashboardPermissionGate>{children}</DashboardPermissionGate>
                </div>
              </SidebarInset>
            </AppSidebarProvider>
          </SidebarConfigProvider>
          <IncomingCallPopup />
        </CGVCallSDKProvider>
      </ProtectedRoute>
    </>
  );
}
