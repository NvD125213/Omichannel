"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, LoaderCircle, Plug } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  callSettingsService,
  type CallConfig,
  type CallUser,
} from "@/services/call-settings/service";

const QUERY_KEY = ["call-settings"];
const WS_TIMEOUT_MS = 8000;

type ConnectionState = "idle" | "testing" | "ok" | "failed";

/** Mở thử WebSocket từ chính trình duyệt, vì đó là nơi softphone sẽ kết nối. */
function testWebSocket(url: string) {
  return new Promise<boolean>((resolve) => {
    let socket: WebSocket;
    try {
      socket = new WebSocket(url, "sip");
    } catch {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => {
      socket.close();
      resolve(false);
    }, WS_TIMEOUT_MS);
    socket.onopen = () => {
      clearTimeout(timer);
      socket.close();
      resolve(true);
    };
    socket.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
  });
}

function splitLines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function SharedConfigForm({
  config,
  canEdit,
}: {
  config: CallConfig;
  canEdit: boolean;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [wsServer, setWsServer] = useState(config.ws_server);
  const [domain, setDomain] = useState(config.sip_domain);
  const [proxy, setProxy] = useState(config.sip_proxy);
  const [iceServers, setIceServers] = useState(config.ice_servers.join("\n"));
  const [domainUuid, setDomainUuid] = useState(config.domain_uuid);
  const [hotlines, setHotlines] = useState(config.hotlines.join("\n"));
  const [apiKey, setApiKey] = useState("");
  const [connection, setConnection] = useState<ConnectionState>("idle");

  const save = useMutation({
    mutationFn: () =>
      callSettingsService.updateConfig({
        ws_server: wsServer,
        sip_domain: domain,
        sip_proxy: proxy,
        ice_servers: splitLines(iceServers),
        domain_uuid: domainUuid,
        hotlines: splitLines(hotlines),
        ...(apiKey ? { api_key: apiKey } : {}),
      }),
    onSuccess: (response) => {
      if (response.status_code >= 400) {
        toast.error(response.message);
        return;
      }
      toast.success(response.message);
      setApiKey("");
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: () => toast.error(i18n("Chưa lưu được cấu hình. Bạn thử lại nhé.")),
  });

  const runTest = async () => {
    setConnection("testing");
    setConnection((await testWebSocket(wsServer)) ? "ok" : "failed");
  };

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="text-sm font-semibold">{i18n("Kết nối tổng đài")}</h3>
        <p className="text-muted-foreground text-sm">
          {i18n("Cấu hình một lần, áp dụng cho mọi nhân viên trong doanh nghiệp.")}
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="call-wss">{i18n("Địa chỉ WSS")}</Label>
          <Input
            id="call-wss"
            value={wsServer}
            disabled={!canEdit}
            placeholder="wss://tongdai.example.vn:7444"
            onChange={(event) => {
              setWsServer(event.target.value);
              setConnection("idle");
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="call-domain">Domain SIP</Label>
          <Input
            id="call-domain"
            value={domain}
            disabled={!canEdit}
            placeholder="demo.cgv.vn"
            onChange={(event) => setDomain(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="call-proxy">Proxy</Label>
          <Input
            id="call-proxy"
            value={proxy}
            disabled={!canEdit}
            placeholder="proxy.example.vn"
            onChange={(event) => setProxy(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="call-uuid">Domain UUID</Label>
          <Input
            id="call-uuid"
            value={domainUuid}
            disabled={!canEdit}
            onChange={(event) => setDomainUuid(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="call-ice">{i18n("Máy chủ STUN/TURN (mỗi dòng một máy)")}</Label>
          <textarea
            id="call-ice"
            rows={2}
            value={iceServers}
            disabled={!canEdit}
            placeholder="stun:stun.example.vn:3478"
            className="border-input w-full rounded-md border bg-transparent px-3 py-2 text-sm"
            onChange={(event) => setIceServers(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="call-hotlines">{i18n("Hotline (mỗi dòng một số)")}</Label>
          <textarea
            id="call-hotlines"
            rows={2}
            value={hotlines}
            disabled={!canEdit}
            className="border-input w-full rounded-md border bg-transparent px-3 py-2 text-sm"
            onChange={(event) => setHotlines(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="call-key">{i18n("Khóa API tổng đài")}</Label>
          <Input
            id="call-key"
            type="password"
            autoComplete="new-password"
            value={apiKey}
            disabled={!canEdit}
            placeholder={config.has_api_key ? i18n("Đã lưu, nhập để đổi") : i18n("Chưa có")}
            onChange={(event) => setApiKey(event.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {canEdit && (
          <Button
            type="button"
            size="sm"
            disabled={save.isPending}
            onClick={() => save.mutate()}
          >
            {save.isPending ? i18n("Đang lưu...") : i18n("Lưu cấu hình")}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!wsServer || connection === "testing"}
          onClick={() => void runTest()}
        >
          {connection === "testing" ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Plug className="size-4" />
          )}
          {i18n("Kiểm tra kết nối")}
        </Button>
        {connection === "ok" && (
          <span className="flex items-center gap-1 text-sm text-emerald-600">
            <CircleCheck className="size-4" />
            {i18n("Kết nối được tới tổng đài")}
          </span>
        )}
        {connection === "failed" && (
          <span className="text-destructive flex items-center gap-1 text-sm">
            <CircleAlert className="size-4" />
            {i18n("Không kết nối được, kiểm tra lại địa chỉ WSS")}
          </span>
        )}
      </div>
    </section>
  );
}

function ExtensionRow({ user, canEdit }: { user: CallUser; canEdit: boolean }) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [extension, setExtension] = useState(user.extension);
  const [password, setPassword] = useState("");
  const [enabled, setEnabled] = useState(user.enabled);

  useEffect(() => {
    setExtension(user.extension);
    setEnabled(user.enabled);
  }, [user.extension, user.enabled]);

  const save = useMutation({
    mutationFn: () =>
      callSettingsService.setUserExtension(user.id, {
        extension,
        password: password || undefined,
        enabled,
      }),
    onSuccess: (response) => {
      if (response.status_code >= 400) {
        toast.error(response.message);
        return;
      }
      toast.success(`${user.name}: ${response.message}`);
      setPassword("");
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: () => toast.error(i18n("Chưa lưu được extension. Bạn thử lại nhé.")),
  });

  const isDirty =
    extension !== user.extension ||
    enabled !== user.enabled ||
    password.length > 0;

  return (
    <tr className="border-t">
      <td className="py-2 pr-3">
        <p className="text-sm font-medium">{user.name}</p>
        <p className="text-muted-foreground text-xs">{user.username}</p>
      </td>
      <td className="py-2 pr-3">
        <Input
          className="h-8 w-24"
          inputMode="numeric"
          value={extension}
          disabled={!canEdit}
          aria-label={i18n("Extension của {name}", { name: asText(user.name) })}
          onChange={(event) => setExtension(event.target.value)}
        />
        {user.duplicate && (
          <Badge variant="destructive" className="mt-1 text-[10px]">
            {i18n("Trùng với người khác")}
          </Badge>
        )}
      </td>
      <td className="py-2 pr-3">
        <Input
          className="h-8 w-36"
          type="password"
          autoComplete="new-password"
          value={password}
          disabled={!canEdit}
          placeholder={user.has_password ? i18n("Đã lưu") : i18n("Chưa có")}
          aria-label={i18n("Mật khẩu extension của {name}", { name: asText(user.name) })}
          onChange={(event) => setPassword(event.target.value)}
        />
      </td>
      <td className="py-2 pr-3">
        <Switch
          checked={enabled}
          disabled={!canEdit}
          aria-label={i18n("Bật gọi cho {name}", { name: asText(user.name) })}
          onCheckedChange={setEnabled}
        />
      </td>
      <td className="py-2 text-right">
        {canEdit && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8"
            disabled={!isDirty || save.isPending}
            onClick={() => save.mutate()}
          >
            {i18n("Lưu")}
          </Button>
        )}
      </td>
    </tr>
  );
}

export function TelephonySettings() {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.MANAGE_CALL_SETTINGS);
  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: callSettingsService.get,
  });

  if (isLoading) return <Skeleton className="h-64 w-full rounded-lg" />;
  if (!data?.data) {
    return (
      <p className="text-muted-foreground text-sm">
        {data?.message ?? i18n("Chưa tải được cấu hình tổng đài.")}
      </p>
    );
  }

  const { config, users } = data.data;
  const duplicates = users.filter((user) => user.duplicate).length;

  return (
    <div className="space-y-6">
      <SharedConfigForm key={config.ws_server} config={config} canEdit={canEdit} />

      <section className="space-y-3 rounded-lg border p-4">
        <div>
          <h3 className="text-sm font-semibold">{i18n("Extension của nhân viên")}</h3>
          <p className="text-muted-foreground text-sm">
            {i18n("Mỗi nhân viên một extension riêng. Xóa extension và lưu để gỡ.")}
          </p>
        </div>
        {duplicates > 0 && (
          <p className="text-destructive flex items-center gap-2 text-sm">
            <CircleAlert className="size-4 shrink-0" />
            {duplicates} {i18n("người đang dùng trùng extension, cuộc gọi đến có thể đổ sai máy.")}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="text-muted-foreground text-xs">
                <th className="pb-2 font-medium">{i18n("Nhân viên")}</th>
                <th className="pb-2 font-medium">Extension</th>
                <th className="pb-2 font-medium">{i18n("Mật khẩu")}</th>
                <th className="pb-2 font-medium">{i18n("Bật gọi")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <ExtensionRow key={user.id} user={user} canEdit={canEdit} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
