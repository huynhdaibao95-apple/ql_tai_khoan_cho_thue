import { ConfigForm } from "@/components/settings/config-form";
import { PasswordForm } from "@/components/settings/password-form";
import { Users } from "@/components/settings/users";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/server/auth";
import { getConfig } from "@/lib/server/config";
import { getDb } from "@/lib/server/db";
import { recentLogs } from "@/lib/server/notify";
import { listUsers } from "@/lib/server/users";

export default async function SettingsPage() {
  const me = await requireUser();
  const title = <h1 className="text-xl font-bold tracking-tight">Cài đặt</h1>;
  if (me.role !== "admin") return <>{title}<PasswordForm /></>;

  const db = getDb();
  const [config, users, logs] = await Promise.all([getConfig(db), listUsers(db), recentLogs(db)]);
  return (
    <>
      {title}
      <Tabs defaultValue="notify" className="gap-4">
        <TabsList className="w-full max-w-xl group-data-horizontal/tabs:h-10">
          <TabsTrigger value="notify">Thông báo</TabsTrigger>
          <TabsTrigger value="users">Người dùng</TabsTrigger>
          <TabsTrigger value="logs">Nhật ký</TabsTrigger>
          <TabsTrigger value="password">Mật khẩu</TabsTrigger>
        </TabsList>
        <TabsContent value="notify" forceMount className="data-[state=inactive]:hidden"><ConfigForm initial={config} /></TabsContent>
        <TabsContent value="users"><Users users={users} me={me.username} /></TabsContent>
        <TabsContent value="logs">
          <section className="rounded-2xl border bg-card px-4">
            {!logs.length && <p className="py-10 text-center text-muted-foreground">Chưa có nhật ký.</p>}
            <ul className="divide-y">
              {logs.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
                  <time className="text-muted-foreground">{l.time}</time>
                  <StatusBadge tone={l.result === "OK" ? "green" : l.result === "LỖI" ? "red" : "gray"}>{l.result}</StatusBadge>
                  <span className="text-muted-foreground">{l.channel}</span>
                  <span className="min-w-0 flex-1 basis-48 break-words">{l.detail}</span>
                </li>
              ))}
            </ul>
          </section>
        </TabsContent>
        <TabsContent value="password"><PasswordForm /></TabsContent>
      </Tabs>
      <p className="text-xs text-muted-foreground tabular-nums">
        Phiên bản v{process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0"} · Cập nhật lúc {process.env.NEXT_PUBLIC_BUILD_TIME ?? ""}
      </p>
    </>
  );
}
