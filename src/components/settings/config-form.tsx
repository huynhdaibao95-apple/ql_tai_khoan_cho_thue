"use client";

import { BellIcon } from "lucide-react";
import { useState } from "react";
import { runCheckAction, saveConfigAction, testNotifyAction } from "@/app/actions";
import { control, Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Config } from "@/lib/types";
import { useAction } from "@/lib/use-action";

const DAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <Card className="grid gap-3 p-5 lg:p-6">
      <div>
        <h2 className="font-lexend text-base font-semibold">{title}</h2>
        {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </Card>
  );
}

export function ConfigForm({ initial }: { initial: Config }) {
  const [cfg, setCfg] = useState(initial);
  const { pending, run } = useAction();
  const set = <K extends keyof Config>(k: K, v: Config[K]) => setCfg((s) => ({ ...s, [k]: v }));
  type TextKey = "services" | "remindDays" | "emailTo" | "emailFrom" | "resendApiKey" | "zaloToken" | "zaloChatId" | "zaloApiBase" | "appUrl";
  const bind = (k: TextKey) => ({
    value: cfg[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value),
  });
  const toggle = (k: "weeklyEnabled" | "monthlyEnabled" | "emailEnabled" | "zaloEnabled", text: string) => (
    <Label className="flex items-center gap-3">
      <Switch checked={cfg[k]} onCheckedChange={(v) => set(k, v)} /> {text}
    </Label>
  );

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveConfigAction(cfg), "Đã lưu cấu hình");
      }}
    >
      <Section title="Dịch vụ cho thuê" note="Hiện thành lựa chọn khi thêm tài khoản. Tài khoản cũ dùng dịch vụ khác vẫn giữ nguyên.">
        <Field label="Danh sách dịch vụ (cách nhau dấu phẩy hoặc xuống dòng)"><Textarea className="bg-card" rows={2} {...bind("services")} /></Field>
      </Section>

      <Section title="Lịch nhắc hạn" note="Hệ thống tự kiểm tra mỗi ngày theo giờ Việt Nam.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Giờ gửi mỗi ngày">
            <SearchableSelect
              ariaLabel="Giờ gửi mỗi ngày"
              value={String(cfg.notifyHour)}
              onValueChange={(v) => set("notifyHour", Number(v))}
              searchPlaceholder="Tìm giờ..."
              options={Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${h}:00` }))}
            />
          </Field>
          <Field label="Nhắc trước (số ngày, cách nhau dấu phẩy)"><Input className={control} {...bind("remindDays")} /></Field>
          <div className="grid content-start gap-2">
            {toggle("weeklyEnabled", "Báo cáo tuần (hết hạn trong 7 ngày)")}
            <SearchableSelect
              ariaLabel="Ngày gửi báo cáo tuần"
              disabled={!cfg.weeklyEnabled}
              value={String(cfg.weeklyDay)}
              onValueChange={(v) => set("weeklyDay", Number(v))}
              searchPlaceholder="Tìm thứ..."
              options={DAYS.map((d, i) => ({ value: String(i + 1), label: d }))}
            />
          </div>
          <div className="grid content-start gap-2">
            {toggle("monthlyEnabled", "Báo cáo tháng (hết hạn trong 30 ngày)")}
            <SearchableSelect
              ariaLabel="Ngày gửi báo cáo tháng"
              disabled={!cfg.monthlyEnabled}
              value={String(cfg.monthlyDay)}
              onValueChange={(v) => set("monthlyDay", Number(v))}
              searchPlaceholder="Tìm ngày..."
              options={Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: `Ngày ${i + 1}` }))}
            />
          </div>
          <Field label="Link webapp đính kèm trong tin nhắn (tuỳ chọn)" className="sm:col-span-2"><Input className={control} type="url" placeholder="https://..." {...bind("appUrl")} /></Field>
        </div>
      </Section>

      <Section
        title="Email nhắc hẹn"
        note={
          cfg.emailProvider === "cloudflare"
            ? "Gửi qua Cloudflare Email Routing (miễn phí). Email nhận phải được xác minh trong Email Routing > Destination addresses, và Email gửi phải thuộc tên miền đã bật Email Routing."
            : "Gửi qua Resend API. Địa chỉ onboarding@resend.dev chỉ gửi được tới email chủ tài khoản Resend."
        }
      >
        {toggle("emailEnabled", "Bật thông báo qua email")}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kênh gửi email">
            <SearchableSelect
              ariaLabel="Kênh gửi email"
              value={cfg.emailProvider}
              onValueChange={(v) => set("emailProvider", v === "resend" ? "resend" : "cloudflare")}
              searchPlaceholder="Tìm kênh gửi..."
              options={[
                { value: "cloudflare", label: "Cloudflare Email Routing (Khuyên dùng)" },
                { value: "resend", label: "Resend API" },
              ]}
            />
          </Field>
          <Field label={cfg.emailProvider === "cloudflare" ? "Email gửi đi (thuộc domain Cloudflare)" : "Email gửi đi"}>
            <Input
              className={control}
              placeholder={cfg.emailProvider === "cloudflare" ? "noreply@huynhdaibao.io.vn" : "onboarding@resend.dev"}
              {...bind("emailFrom")}
            />
          </Field>
          <Field label="Email nhận (nhiều email cách nhau dấu phẩy)" className="sm:col-span-2">
            <Input className={control} placeholder="huynhdaibao95@gmail.com" {...bind("emailTo")} />
          </Field>
          {cfg.emailProvider === "resend" && (
            <Field label="Resend API key" className="sm:col-span-2">
              <Input className={control} type="password" autoComplete="off" placeholder="re_..." {...bind("resendApiKey")} />
            </Field>
          )}
        </div>
        <Button type="button" variant="outline" size="lg" className="w-fit rounded-xl" disabled={pending} onClick={() => run(() => testNotifyAction("email", cfg))}>
          Gửi thử email
        </Button>
      </Section>

      <Section title="Zalo Bot">
        {toggle("zaloEnabled", "Bật thông báo qua Zalo Bot")}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Bot token"><Input className={control} type="password" autoComplete="off" placeholder="123456789:AbCdEf..." {...bind("zaloToken")} /></Field>
          <Field label="Chat ID (nhiều ID cách nhau dấu phẩy)"><Input className={control} {...bind("zaloChatId")} /></Field>
          <Field label="API base (chỉ đổi khi cần)" className="sm:col-span-2"><Input className={control} {...bind("zaloApiBase")} /></Field>
        </div>
        <Button type="button" variant="outline" size="lg" className="w-fit" disabled={pending} onClick={() => run(() => testNotifyAction("zalo", cfg))}>Gửi thử Zalo</Button>
      </Section>

      <div className="flex flex-wrap justify-between gap-2">
        <Button type="submit" size="lg" disabled={pending}>Lưu cấu hình</Button>
        <Button type="button" variant="ghost" size="lg" disabled={pending} onClick={() => run(runCheckAction)}>
          <BellIcon /> Gửi báo cáo ngay (theo cấu hình đã lưu)
        </Button>
      </div>
    </form>
  );
}
