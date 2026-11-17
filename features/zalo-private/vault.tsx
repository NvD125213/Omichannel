"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/contexts/auth-context";
import {
  forgetSecret,
  generateKeyPair,
  newRecoveryCode,
  normalizeRecoveryCode,
  publicKeyOf,
  recallSecret,
  rememberSecret,
  toB64,
  unwrapSecret,
  wrapSecret,
} from "@/lib/zalo-private-crypto";
import { getPrivateKey, rewrapPrivateKey, setupPrivateKey, type PrivateKeyInfo } from "@/services/zalo-private";

export type VaultStatus = "loading" | "error" | "none" | "locked" | "unlocked";

interface VaultValue {
  status: VaultStatus;
  error: string | null;
  secret: Uint8Array | null;
  /** Tạo hộp thư (hoặc tạo lại khi quên hết, xóa Zalo riêng cũ). Trả mã khôi phục để người dùng lưu. */
  create: (password: string, replace?: boolean) => Promise<string>;
  unlock: (password: string) => Promise<void>;
  recover: (code: string, newPassword: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  lock: () => void;
}

const VaultContext = createContext<VaultValue | null>(null);
export const vaultKey = ["zalo-private", "key"] as const;

export function usePrivateVault(): VaultValue {
  const value = useContext(VaultContext);
  if (!value) throw new Error("usePrivateVault phải nằm trong PrivateVaultProvider");
  return value;
}

function fail(res: { status_code: number; message: string }) {
  if (res.status_code >= 400) throw new Error(res.message);
}

/** Giữ khóa đã mở trong bộ nhớ của tab. Mật khẩu và khóa riêng không bao giờ rời trình duyệt. */
export function PrivateVaultProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const queryClient = useQueryClient();
  const [secret, setSecret] = useState<Uint8Array | null>(null);

  const key = useQuery({
    queryKey: vaultKey,
    queryFn: async () => {
      const res = await getPrivateKey();
      fail(res);
      return res.data;
    },
    enabled: !!userId,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const info: PrivateKeyInfo | undefined = key.data;

  useEffect(() => {
    if (!userId || !info?.exists || secret) return;
    const remembered = recallSecret(userId);
    // Khóa nhớ trong tab phải khớp khóa công khai hiện tại (hộp thư có thể vừa được tạo lại ở tab khác)
    if (remembered && publicKeyOf(remembered) === info.public_key) setSecret(remembered);
    else if (remembered) forgetSecret(userId);
  }, [userId, info, secret]);

  const accept = useCallback(
    (value: Uint8Array) => {
      if (info?.public_key && publicKeyOf(value) !== info.public_key) throw new Error("Khóa không khớp hộp thư");
      rememberSecret(userId, value);
      setSecret(value);
    },
    [info?.public_key, userId],
  );

  const create = useCallback(
    async (password: string, replace = false) => {
      const pair = generateKeyPair();
      const recovery = newRecoveryCode();
      const res = await setupPrivateKey({
        public_key: toB64(pair.publicKey),
        wrapped_by_password: await wrapSecret(pair.secretKey, password),
        wrapped_by_recovery: await wrapSecret(pair.secretKey, normalizeRecoveryCode(recovery)),
        replace,
      });
      fail(res);
      queryClient.setQueryData(vaultKey, res.data);
      rememberSecret(userId, pair.secretKey);
      setSecret(pair.secretKey);
      if (replace) queryClient.invalidateQueries({ queryKey: ["zalo-private"] });
      return recovery;
    },
    [queryClient, userId],
  );

  const unlock = useCallback(
    async (password: string) => {
      if (!info?.wrapped_by_password) throw new Error("Chưa có hộp thư");
      let value: Uint8Array;
      try {
        value = await unwrapSecret(info.wrapped_by_password, password);
      } catch {
        throw new Error("Mật khẩu hộp thư chưa đúng");
      }
      accept(value);
    },
    [info, accept],
  );

  const recover = useCallback(
    async (code: string, newPassword: string) => {
      if (!info?.wrapped_by_recovery) throw new Error("Chưa có hộp thư");
      let value: Uint8Array;
      try {
        value = await unwrapSecret(info.wrapped_by_recovery, normalizeRecoveryCode(code));
      } catch {
        throw new Error("Mã khôi phục chưa đúng");
      }
      const res = await rewrapPrivateKey(await wrapSecret(value, newPassword));
      fail(res);
      await queryClient.invalidateQueries({ queryKey: vaultKey });
      accept(value);
    },
    [info, accept, queryClient],
  );

  const changePassword = useCallback(
    async (newPassword: string) => {
      if (!secret) throw new Error("Hãy mở khóa hộp thư trước");
      const res = await rewrapPrivateKey(await wrapSecret(secret, newPassword));
      fail(res);
      await queryClient.invalidateQueries({ queryKey: vaultKey });
    },
    [secret, queryClient],
  );

  const lock = useCallback(() => {
    forgetSecret(userId);
    setSecret(null);
  }, [userId]);

  // WebCrypto chỉ có trên HTTPS (hoặc localhost); thiếu nó thì không mở được, đừng báo nhầm là sai mật khẩu
  const cryptoReady = typeof window === "undefined" || Boolean(window.crypto?.subtle);
  const status: VaultStatus = !cryptoReady
    ? "error"
    : key.isLoading
    ? "loading"
    : key.isError
      ? "error"
      : !info?.exists
        ? "none"
        : secret
          ? "unlocked"
          : "locked";

  const value = useMemo<VaultValue>(
    () => ({
      status,
      error: !cryptoReady
        ? "Trình duyệt chỉ cho mã hóa trên kết nối HTTPS. Hãy mở trang bằng địa chỉ https://."
        : key.isError
          ? (key.error as Error).message
          : null,
      secret,
      create,
      unlock,
      recover,
      changePassword,
      lock,
    }),
    [status, cryptoReady, key.isError, key.error, secret, create, unlock, recover, changePassword, lock],
  );
  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}
