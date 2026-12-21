import AppChatbotSidebar from "@/components/app-chatbot-sidebar";
import { AppearanceBootScript } from "@/components/appearance-boot-script";
import { AppearanceStyle } from "@/components/appearance-style";
import { CGVCallSDKProvider } from "@/components/cgv-call-sdk-provider";
import { DashboardHeader } from "@/components/dashboard-header";
import { ProtectedRoute } from "@/components/protected-route";
import { AppSidebarProvider } from "@/components/app-sidebar-provider";
import { KeyboardShortcuts } from "@/components/shortcuts/keyboard-shortcuts";
import { SidebarInset } from "@/components/ui/sidebar";
import { SidebarConfigProvider } from "@/contexts/sidebar-context";
import { ChatbotGraphGuard } from "@/components/chatbot-graph-guard";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default function ChatbotLayout({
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
          <ChatbotGraphGuard>
            <SidebarConfigProvider>
              <AppSidebarProvider>
                <KeyboardShortcuts />
                <AppChatbotSidebar />
                <SidebarInset className="flex h-svh min-h-0 flex-col overflow-hidden">
                  <Suspense>
                    <DashboardHeader />
                  </Suspense>
                  <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden has-data-dashboard-inset-flush:p-0">
                    {children}
                  </div>
                </SidebarInset>
              </AppSidebarProvider>
            </SidebarConfigProvider>
          </ChatbotGraphGuard>
        </CGVCallSDKProvider>
      </ProtectedRoute>
    </>
  );
}
