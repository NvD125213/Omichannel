import apiClient from "@/lib/api-client";

/** Trạng thái phiên Zalo do cầu nối báo. */
export type ZaloPersonalStatus =
  | "new"
  | "connected"
  | "reconnecting"
  | "displaced"
  | "need_login";

export interface ZaloPersonalChannel {
  id: string;
  name: string | null;
  mode: "public" | "private";
  inbox_id: number | null;
  zalo_name: string | null;
  zalo_avatar: string | null;
  status: ZaloPersonalStatus;
  live: boolean;
  has_session: boolean;
  last_connected_at: string | null;
  created_at: string | null;
}

export type ZaloPersonalLoginStatus =
  | "idle"
  | "starting"
  | "waiting_scan"
  | "scanned"
  | "done"
  | "expired"
  | "declined"
  | "aborted"
  | "wrong_account"
  | "already_connected"
  | "error";

export interface ZaloPersonalLogin {
  status: ZaloPersonalLoginStatus;
  /** PNG mã hóa base64, chỉ có khi đang chờ quét */
  qr_image: string | null;
  scanned: { name: string | null; avatar: string | null } | null;
  message: string | null;
  channel?: ZaloPersonalChannel;
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

const base = (tenantId: string) =>
  `/messaging/tenants/${tenantId}/zalo-personal`;

export const listZaloPersonal = async (tenantId: string) =>
  (await apiClient.get<ApiBody<ZaloPersonalChannel[]>>(base(tenantId))).data;

export const createZaloPersonal = async (tenantId: string, name: string) =>
  (
    await apiClient.post<
      ApiBody<ZaloPersonalChannel & { login: ZaloPersonalLogin }>
    >(base(tenantId), { name })
  ).data;

export const startZaloPersonalLogin = async (tenantId: string, id: string) =>
  (
    await apiClient.post<ApiBody<ZaloPersonalLogin>>(
      `${base(tenantId)}/${id}/login`,
    )
  ).data;

export const getZaloPersonalLogin = async (tenantId: string, id: string) =>
  (
    await apiClient.get<ApiBody<ZaloPersonalLogin>>(
      `${base(tenantId)}/${id}/login`,
    )
  ).data;

export const cancelZaloPersonalLogin = async (tenantId: string, id: string) =>
  (
    await apiClient.delete<ApiBody<ZaloPersonalLogin>>(
      `${base(tenantId)}/${id}/login`,
    )
  ).data;

export const reconnectZaloPersonal = async (tenantId: string, id: string) =>
  (
    await apiClient.post<ApiBody<ZaloPersonalChannel>>(
      `${base(tenantId)}/${id}/reconnect`,
    )
  ).data;

export const deleteZaloPersonal = async (
  tenantId: string,
  id: string,
  deleteInbox: boolean,
) =>
  (
    await apiClient.delete<ApiBody<unknown>>(`${base(tenantId)}/${id}`, {
      params: { delete_inbox: deleteInbox },
    })
  ).data;

// --- Nhóm Zalo cá nhân (dùng chung kiểu cho Public và Private) -------------------------------------------------

export type ZaloGroupRole = "owner" | "deputy" | "member";

export interface ZaloGroupMember {
  id: string;
  name: string | null;
  avatar: string | null;
  role: ZaloGroupRole;
  is_me: boolean;
}

export interface ZaloGroupSettings {
  blockName: boolean;
  signAdminMsg: boolean;
  setTopicOnly: boolean;
  enableMsgHistory: boolean;
  joinAppr: boolean;
  lockCreatePost: boolean;
  lockCreatePoll: boolean;
  lockSendMsg: boolean;
  lockViewMember: boolean;
  addMemberOnly: boolean;
}

export interface ZaloGroupDetail {
  id: string;
  name: string | null;
  description: string | null;
  avatar: string | null;
  total_members: number;
  listed_members: number;
  my_role: ZaloGroupRole;
  settings: ZaloGroupSettings;
  pending_count: number;
  members: ZaloGroupMember[];
  offset: number;
  has_more: boolean;
  /** Chỉ có ở chế độ Public: tài khoản Zalo của nhóm, để tìm người theo số điện thoại */
  channel_id?: string;
}

export interface ZaloUserBrief {
  id: string;
  name: string | null;
  avatar: string | null;
}

export type ZaloGroupAction =
  | "add_members"
  | "remove_members"
  | "block_members"
  | "unblock_members"
  | "approve_pending"
  | "reject_pending"
  | "rename"
  | "enable_link"
  | "disable_link"
  | "add_deputies"
  | "remove_deputies"
  | "transfer_owner"
  | "update_settings"
  | "leave"
  | "disperse"
  | "create_poll";

export interface ZaloGroupActionBody {
  action: ZaloGroupAction;
  user_ids?: string[];
  user_id?: string;
  name?: string;
  settings?: Partial<ZaloGroupSettings>;
  silent?: boolean;
  confirm_name?: string;
  question?: string;
  options?: string[];
  allow_multi?: boolean;
  allow_add_option?: boolean;
  anonymous?: boolean;
  expired_time?: number;
}

export interface ZaloGroupLink {
  enabled: boolean;
  link: string | null;
  expires_at?: number | null;
}

/** Cách gọi API nhóm; Public đi theo hội thoại, Private đi theo cuộc trò chuyện riêng. */
export interface ZaloGroupApi {
  detail: (offset: number) => Promise<ApiBody<ZaloGroupDetail>>;
  link: () => Promise<ApiBody<ZaloGroupLink>>;
  pending: () => Promise<ApiBody<{ users: ZaloUserBrief[] }>>;
  blocked: () => Promise<
    ApiBody<{ users: ZaloUserBrief[]; has_more: boolean }>
  >;
  act: (body: ZaloGroupActionBody) => Promise<ApiBody<Record<string, unknown>>>;
  findUser: (
    phone: string,
    channelId?: string,
  ) => Promise<ApiBody<ZaloUserBrief>>;
}

export type { ApiBody as ZaloApiBody };

const convGroup = (tenantId: string, conversationId: number) =>
  `${base(tenantId)}/conversations/${conversationId}/group`;

export const publicGroupApi = (
  tenantId: string,
  conversationId: number,
): ZaloGroupApi => ({
  detail: async (offset) =>
    (
      await apiClient.get<ApiBody<ZaloGroupDetail>>(
        convGroup(tenantId, conversationId),
        { params: { offset, limit: 50 } },
      )
    ).data,
  link: async () =>
    (await apiClient.get(`${convGroup(tenantId, conversationId)}/link`)).data,
  pending: async () =>
    (await apiClient.get(`${convGroup(tenantId, conversationId)}/pending`))
      .data,
  blocked: async () =>
    (await apiClient.get(`${convGroup(tenantId, conversationId)}/blocked`))
      .data,
  act: async (body) =>
    (
      await apiClient.post(
        `${convGroup(tenantId, conversationId)}/actions`,
        body,
      )
    ).data,
  findUser: async (phone, channelId) =>
    (
      await apiClient.get(`${base(tenantId)}/${channelId}/find-user`, {
        params: { phone },
      })
    ).data,
});

// --- Cảm xúc, nhóm của tài khoản, tạo nhóm (kênh dùng chung) --------------------------------------------------

/** Mã cảm xúc Zalo và biểu tượng hiển thị */
export const ZALO_REACTIONS: { icon: string; emoji: string; label: string }[] =
  [
    { icon: "/-heart", emoji: "❤️", label: "Thả tim" },
    { icon: "/-strong", emoji: "👍", label: "Thích" },
    { icon: ":>", emoji: "😆", label: "Haha" },
    { icon: ":o", emoji: "😮", label: "Ngạc nhiên" },
    { icon: ":-((", emoji: "😢", label: "Buồn" },
    { icon: ":-h", emoji: "😡", label: "Phẫn nộ" },
  ];

export const reactZaloPersonalMessage = async (
  tenantId: string,
  conversationId: number,
  messageId: number,
  icon: string,
) =>
  (
    await apiClient.post<ApiBody<unknown>>(
      `${base(tenantId)}/conversations/${conversationId}/messages/${messageId}/reaction`,
      { icon },
    )
  ).data;

export interface ZaloChannelGroup {
  id: string;
  name: string | null;
  avatar: string | null;
  total_members: number | null;
  sync_enabled: boolean;
  sync_manual: boolean;
  conversation_id: number | null;
}

export const listZaloChannelGroups = async (
  tenantId: string,
  channelId: string,
) =>
  (
    await apiClient.get<
      ApiBody<{ items: ZaloChannelGroup[]; auto_max_members: number }>
    >(`${base(tenantId)}/${channelId}/all-groups`)
  ).data;

export const setZaloGroupSync = async (
  tenantId: string,
  channelId: string,
  groupId: string,
  enabled: boolean,
) =>
  (
    await apiClient.put<ApiBody<unknown>>(
      `${base(tenantId)}/${channelId}/all-groups/${groupId}/sync`,
      { enabled },
    )
  ).data;

export const createZaloGroup = async (
  tenantId: string,
  channelId: string,
  name: string,
  userIds: string[],
) =>
  (
    await apiClient.post<ApiBody<{ group_id: string; failed: string[] }>>(
      `${base(tenantId)}/${channelId}/groups`,
      {
        name: name || undefined,
        user_ids: userIds,
      },
    )
  ).data;

export const listZaloChannelFriends = async (
  tenantId: string,
  channelId: string,
  fresh = false,
) =>
  (
    await apiClient.get<
      ApiBody<
        {
          id: string;
          name: string | null;
          avatar: string | null;
          phone: string | null;
        }[]
      >
    >(`${base(tenantId)}/${channelId}/friends`, {
      params: { fresh: fresh || undefined },
    })
  ).data;

export const openZaloChannelConversation = async (
  tenantId: string,
  channelId: string,
  threadType: "user" | "group",
  threadId: string,
) =>
  (
    await apiClient.post<ApiBody<{ conversation_id: number }>>(
      `${base(tenantId)}/${channelId}/conversations`,
      {
        thread_type: threadType,
        thread_id: threadId,
      },
    )
  ).data;
