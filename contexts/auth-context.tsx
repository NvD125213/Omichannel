"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  clearTokens,
  getAccessToken,
  isAuthenticated as checkAuthenticated,
  setAccessToken,
} from "@/lib/auth";
import { loginApi } from "@/services/auth/sign-in";
import { logoutApi } from "@/services/auth/log-out";
import { twoFactorLoginApi } from "@/services/auth/two-factor";
import { User } from "@/lib/types";
import { useRouter } from "next/navigation";
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { Permission } from "@/constants/permission";
import { useNavigationEvents } from "@/hooks/use-navigation-events";
import { useMe } from "@/hooks/user/use-me";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { getCurrentUserApi } from "@/services/user/user-current";
import { useChatStore } from "@/features/chats/utils/use-chat";
import { useChatUnreadStore } from "@/features/chats/utils/chat-unread-store";
import { isAxiosError } from "axios";

function isNetworkAuthError(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
}

/** Xóa cache session cũ khi đổi tài khoản (React Query + zustand chat). */
async function clearSessionClientCache(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  await queryClient.cancelQueries();
  queryClient.clear();
  useChatStore.getState().reset();
  useChatUnreadStore.getState().reset();
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAuthPending: boolean;
  isConnectionError: boolean;
  retryAuth: () => void;
  login: (
    name_tenant: string,
    username: string,
    password: string,
  ) => Promise<{ challengeToken: string } | null>;
  completeTwoFactorLogin: (
    challengeToken: string,
    code: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  permissions: Permission[];
  hasPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
  hasAllPermissions: (permissions: Permission[]) => boolean;
  isPlatformAdmin: boolean;
  /** Hệ thống tenant được dùng; thiếu key nghĩa là bật. */
  modules: Record<string, boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function createUserFromMe(meData: {
  id: string;
  username: string;
  fullname: string;
  email: string;
  role: string;
  level: string;
  tenant_id: string;
  graph_id: string;
  graph_activated: number;
  is_active: number;
  permissions: string[];
}): User {
  return {
    id: meData.id,
    username: meData.username,
    fullname: meData.fullname,
    email: meData.email,
    role: meData.role,
    level: meData.level,
    tenant_id: meData.tenant_id,
    graph_id: meData.graph_id,
    graph_activated: meData.graph_activated,
    is_active: meData.is_active,
    permissions: meData.permissions || [],
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const router = useRouter();
  const isLoggingOutRef = useRef(false);

  useNavigationEvents();

  const hasToken = Boolean(getAccessToken());
  const sessionInvalidatedRef = useRef(false);
  const {
    data: meData,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useMe();

  const user = meData ? createUserFromMe(meData) : null;
  const permissions = useMemo(
    () => (meData?.permissions ?? []) as Permission[],
    [meData?.permissions],
  );
  const isPlatformAdmin = meData?.is_platform_admin === true;
  const modules = useMemo(() => meData?.modules ?? {}, [meData?.modules]);

  const isConnectionError =
    hasToken && isError && isNetworkAuthError(error);

  // Một nguồn sự thật: đang chờ /user/current khi còn token
  const isLoading =
    hasToken &&
    !isConnectionError &&
    (isPending || (isFetching && !meData));
  const isAuthPending = isLoading;
  const isAuthenticated = !!user && checkAuthenticated();

  const retryAuth = useCallback(() => {
    sessionInvalidatedRef.current = false;
    void refetch();
  }, [refetch]);

  useLayoutEffect(() => {
    if (meData) {
      sessionInvalidatedRef.current = false;
    }
  }, [meData]);

  const hasPermission = useCallback(
    (permission: Permission): boolean => permissions.includes(permission),
    [permissions],
  );

  const hasAnyPermission = useCallback(
    (requiredPermissions: Permission[]): boolean => {
      if (!requiredPermissions?.length) return true;
      return requiredPermissions.some((permission) =>
        permissions.includes(permission),
      );
    },
    [permissions],
  );

  const hasAllPermissions = useCallback(
    (requiredPermissions: Permission[]): boolean => {
      if (!requiredPermissions?.length) return true;
      return requiredPermissions.every((permission) =>
        permissions.includes(permission),
      );
    },
    [permissions],
  );

  const logout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;

    try {
      // Gọi API trước khi xóa token — logout cần Bearer access token
      await logoutApi();
    } catch {
      // Vẫn xóa phiên phía client dù API lỗi
    } finally {
      clearTokens();
      await clearSessionClientCache(queryClient);
      router.replace("/sign-in");
    }
  }, [router, queryClient]);

  const startSession = useCallback(
    async (accessToken: string) => {
      setAccessToken(accessToken);
      // Đảm bảo không còn data tài khoản cũ trước khi fetch /me
      await clearSessionClientCache(queryClient);
      await queryClient.fetchQuery({
        queryKey: ["me"],
        queryFn: getCurrentUserApi,
      });
    },
    [queryClient],
  );

  const login = useCallback(
    async (name_tenant: string, username: string, password: string) => {
      isLoggingOutRef.current = false;
      const response = await loginApi({ name_tenant, username, password });
      if (response.data.two_factor_required && response.data.challenge_token) {
        return { challengeToken: response.data.challenge_token };
      }
      if (!response.data.access_token) {
        throw new Error("Không nhận được phiên đăng nhập");
      }
      await startSession(response.data.access_token);
      return null;
    },
    [startSession],
  );

  const completeTwoFactorLogin = useCallback(
    async (challengeToken: string, code: string) => {
      isLoggingOutRef.current = false;
      const response = await twoFactorLoginApi(challengeToken, code);
      await startSession(response.data.access_token);
    },
    [startSession],
  );

  useLayoutEffect(() => {
    if (!isError || !getAccessToken() || isLoggingOutRef.current) return;
    if (isNetworkAuthError(error)) return;
    if (sessionInvalidatedRef.current) return;

    sessionInvalidatedRef.current = true;
    toast.error(i18n("Phiên đăng nhập không hợp lệ hoặc đã hết hạn"));
    void logout();
  }, [error, isError, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        isAuthPending,
        isConnectionError,
        retryAuth,
        login,
        completeTwoFactorLogin,
        logout,
        permissions,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        isPlatformAdmin,
        modules,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
