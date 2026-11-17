import apiClient from "@/lib/api-client";
import type { WrappedKey } from "@/lib/zalo-private-crypto";
import type {
  ZaloApiBody,
  ZaloGroupApi,
  ZaloPersonalChannel,
  ZaloPersonalLogin,
  ZaloUserBrief,
} from "@/services/chatwoot/zalo-personal";

const base = "/zalo-private";

export interface PrivateKeyInfo {
  exists: boolean;
  public_key?: string;
  wrapped_by_password?: WrappedKey;
  wrapped_by_recovery?: WrappedKey;
  created_at?: string;
}

/** Một dòng tin (hoặc sự kiện nhóm); `sealed` chỉ trình duyệt của chủ hộp thư mở được. */
export interface PrivateMessageRow {
  id: string;
  kind: "message" | "group_event";
  direction: "in" | "out" | "device";
  ts: number;
  sealed: string;
  zalo_msg_id: string | null;
  recalled: boolean;
}

export interface PrivateThread {
  id: string;
  channel_id: string;
  thread_type: "user" | "group";
  last_message_at: number | null;
  unread_count: number;
  last_message: PrivateMessageRow | null;
  shared_customer_id?: string | null;
  thread_id?: string;
  pinned?: boolean;
  muted?: boolean;
}

export const getPrivateKey = async () =>
  (await apiClient.get<ZaloApiBody<PrivateKeyInfo>>(`${base}/key`)).data;

export const setupPrivateKey = async (payload: {
  public_key: string;
  wrapped_by_password: WrappedKey;
  wrapped_by_recovery: WrappedKey;
  replace?: boolean;
}) =>
  (await apiClient.put<ZaloApiBody<PrivateKeyInfo>>(`${base}/key`, payload))
    .data;

export const rewrapPrivateKey = async (wrapped_by_password: WrappedKey) =>
  (
    await apiClient.patch<ZaloApiBody<unknown>>(`${base}/key`, {
      wrapped_by_password,
    })
  ).data;

export const listPrivateAccounts = async () =>
  (await apiClient.get<ZaloApiBody<ZaloPersonalChannel[]>>(`${base}/accounts`))
    .data;

export const createPrivateAccount = async (name: string) =>
  (
    await apiClient.post<
      ZaloApiBody<ZaloPersonalChannel & { login: ZaloPersonalLogin }>
    >(`${base}/accounts`, { name })
  ).data;

export const privateLoginApi = {
  start: async (id: string) =>
    (
      await apiClient.post<ZaloApiBody<ZaloPersonalLogin>>(
        `${base}/accounts/${id}/login`,
      )
    ).data,
  status: async (id: string) =>
    (
      await apiClient.get<ZaloApiBody<ZaloPersonalLogin>>(
        `${base}/accounts/${id}/login`,
      )
    ).data,
  cancel: async (id: string) =>
    (
      await apiClient.delete<ZaloApiBody<ZaloPersonalLogin>>(
        `${base}/accounts/${id}/login`,
      )
    ).data,
};

export const reconnectPrivateAccount = async (id: string) =>
  (
    await apiClient.post<ZaloApiBody<ZaloPersonalChannel>>(
      `${base}/accounts/${id}/reconnect`,
    )
  ).data;

export const deletePrivateAccount = async (id: string) =>
  (
    await apiClient.delete<ZaloApiBody<{ logged_out: boolean }>>(
      `${base}/accounts/${id}`,
    )
  ).data;

export const listPrivateThreads = async () =>
  (await apiClient.get<ZaloApiBody<PrivateThread[]>>(`${base}/threads`)).data;

export const listPrivateMessages = async (threadId: string, before?: number) =>
  (
    await apiClient.get<
      ZaloApiBody<{ items: PrivateMessageRow[]; has_more: boolean }>
    >(`${base}/threads/${threadId}/messages`, {
      params: { before, limit: 50 },
    })
  ).data;

export const markPrivateThreadRead = async (threadId: string) =>
  (
    await apiClient.post<ZaloApiBody<unknown>>(
      `${base}/threads/${threadId}/read`,
    )
  ).data;

export const sendPrivateMessage = async (threadId: string, text: string) =>
  (
    await apiClient.post<ZaloApiBody<{ msg_id: string | null }>>(
      `${base}/threads/${threadId}/messages`,
      { text },
    )
  ).data;

export const sendPrivateToPhone = async (
  channelId: string,
  phone: string,
  text: string,
) =>
  (
    await apiClient.post<ZaloApiBody<{ msg_id: string | null }>>(
      `${base}/accounts/${channelId}/messages`,
      { phone, text },
    )
  ).data;

export const privateGroupApi = (
  threadId: string,
  channelId: string,
): ZaloGroupApi => ({
  detail: async (offset) =>
    (
      await apiClient.get(`${base}/threads/${threadId}/group`, {
        params: { offset, limit: 50 },
      })
    ).data,
  link: async () =>
    (await apiClient.get(`${base}/threads/${threadId}/group/link`)).data,
  pending: async () =>
    (await apiClient.get(`${base}/threads/${threadId}/group/pending`)).data,
  blocked: async () =>
    (await apiClient.get(`${base}/threads/${threadId}/group/blocked`)).data,
  act: async (body) =>
    (await apiClient.post(`${base}/threads/${threadId}/group/actions`, body))
      .data,
  findUser: async (phone) =>
    (
      await apiClient.get<ZaloApiBody<ZaloUserBrief>>(
        `${base}/accounts/${channelId}/find-user`,
        { params: { phone } },
      )
    ).data,
});

export interface PrivateQuote {
  msg_id: string;
  cli_msg_id?: string | null;
  uid_from?: string | null;
  ts?: number | null;
  msg_type?: string | null;
  content?: string | null;
}

export const sendPrivateReply = async (
  threadId: string,
  text: string,
  quote?: PrivateQuote | null,
) =>
  (
    await apiClient.post<ZaloApiBody<{ msg_id: string | null }>>(
      `${base}/threads/${threadId}/messages`,
      {
        text,
        quote: quote ?? undefined,
      },
    )
  ).data;

export const sendPrivateFiles = async (
  threadId: string,
  files: File[],
  text: string,
) => {
  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  form.append("text", text);
  return (
    await apiClient.post<ZaloApiBody<{ msg_id: string | null }>>(
      `${base}/threads/${threadId}/attachments`,
      form,
    )
  ).data;
};

export const reactPrivateMessage = async (
  threadId: string,
  rowId: string,
  icon: string,
  cliMsgId?: string | null,
) =>
  (
    await apiClient.post<ZaloApiBody<unknown>>(
      `${base}/threads/${threadId}/messages/${rowId}/reaction`,
      {
        icon,
        cli_msg_id: cliMsgId ?? undefined,
      },
    )
  ).data;

export const sharePrivateThread = async (
  threadId: string,
  customerId: string,
  note: string,
) =>
  (
    await apiClient.post<
      ZaloApiBody<{ customer_id: string; customer_name: string }>
    >(`${base}/threads/${threadId}/share`, {
      customer_id: customerId,
      note,
    })
  ).data;

export const createPrivateGroup = async (
  channelId: string,
  name: string,
  userIds: string[],
) =>
  (
    await apiClient.post<ZaloApiBody<{ group_id: string; failed: string[] }>>(
      `${base}/accounts/${channelId}/groups`,
      {
        name: name || undefined,
        user_ids: userIds,
      },
    )
  ).data;

// --- Danh bạ, lời mời kết bạn, hồ sơ, thao tác với tin, ghim / tắt chuông -------------------------------------

export interface DirectoryPerson {
  id: string;
  name: string | null;
  avatar: string | null;
  phone?: string | null;
}

export interface DirectoryGroup {
  id: string;
  name: string | null;
  avatar: string | null;
  total_members: number | null;
}

export interface FriendRequestItem extends DirectoryPerson {
  message: string | null;
  time: number | null;
}

export interface ZaloProfile {
  id: string;
  name: string | null;
  zalo_name: string | null;
  avatar: string | null;
  cover: string | null;
  gender: number | null;
  dob: string | null;
  status: string | null;
  phone: string | null;
  alias: string | null;
  is_friend: boolean;
  requested_by_me: boolean;
  requested_me: boolean;
  blocked: boolean;
}

export type FriendAction =
  | "accept"
  | "reject"
  | "send"
  | "undo"
  | "remove"
  | "block"
  | "unblock"
  | "alias"
  | "remove_alias";

export const getPrivateDirectory = async (channelId: string, fresh = false) =>
  (
    await apiClient.get<
      ZaloApiBody<{ friends: DirectoryPerson[]; groups: DirectoryGroup[] }>
    >(`${base}/accounts/${channelId}/directory`, {
      params: { fresh: fresh || undefined },
    })
  ).data;

export const openPrivateThread = async (
  channelId: string,
  threadType: "user" | "group",
  threadId: string,
) =>
  (
    await apiClient.post<
      ZaloApiBody<{ id: string; thread_type: string; thread_id: string }>
    >(`${base}/accounts/${channelId}/threads`, {
      thread_type: threadType,
      thread_id: threadId,
    })
  ).data;

export const getFriendRequests = async (channelId: string) =>
  (
    await apiClient.get<
      ZaloApiBody<{
        received: FriendRequestItem[];
        sent: FriendRequestItem[];
        suggested: FriendRequestItem[];
      }>
    >(`${base}/accounts/${channelId}/friend-requests`)
  ).data;

export const privateFriendAction = async (
  channelId: string,
  action: FriendAction,
  userId: string,
  extra?: { message?: string; alias?: string },
) =>
  (
    await apiClient.post<ZaloApiBody<unknown>>(
      `${base}/accounts/${channelId}/friends/actions`,
      {
        action,
        user_id: userId,
        ...extra,
      },
    )
  ).data;

export const getZaloProfile = async (channelId: string, userId: string) =>
  (
    await apiClient.get<ZaloApiBody<ZaloProfile>>(
      `${base}/accounts/${channelId}/users/${userId}`,
    )
  ).data;

export const undoPrivateMessage = async (
  threadId: string,
  rowId: string,
  cliMsgId?: string | null,
) =>
  (
    await apiClient.post<ZaloApiBody<unknown>>(
      `${base}/threads/${threadId}/messages/${rowId}/undo`,
      { cli_msg_id: cliMsgId ?? undefined },
    )
  ).data;

export const deletePrivateMessage = async (
  threadId: string,
  rowId: string,
  cliMsgId?: string | null,
  uidFrom?: string | null,
) =>
  (
    await apiClient.post<ZaloApiBody<unknown>>(
      `${base}/threads/${threadId}/messages/${rowId}/delete`,
      {
        cli_msg_id: cliMsgId ?? undefined,
        uid_from: uidFrom ?? undefined,
      },
    )
  ).data;

export const forwardPrivateMessage = async (
  threadId: string,
  text: string,
  targets: { thread_type: "user" | "group"; thread_id: string }[],
) =>
  (
    await apiClient.post<ZaloApiBody<{ sent: number; failed: number }>>(
      `${base}/threads/${threadId}/forward`,
      { text, targets },
    )
  ).data;

export const setPrivateThreadPrefs = async (
  threadId: string,
  prefs: { pinned?: boolean; muted?: boolean },
) =>
  (
    await apiClient.patch<ZaloApiBody<{ pinned: boolean; muted: boolean }>>(
      `${base}/threads/${threadId}`,
      prefs,
    )
  ).data;
