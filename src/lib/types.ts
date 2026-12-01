export type Role = "admin" | "staff";

export type SessionUser = { username: string; name: string; role: Role };
export type UserRow = SessionUser & { active: boolean };

export type Account = {
  id: string;
  service: string;
  account: string;
  password: string;
  customer: string;
  phone: string;
  email: string;
  zalo: string;
  fb: string;
  startDate: string;
  endDate: string;
  price: number | null;
  status: "active" | "cancelled";
  note: string;
  cycleMonths?: number | null;
};

export type CustomerSuggestion = {
  customer: string;
  phone: string;
  email: string;
  zalo: string;
  fb: string;
};

/** Dữ liệu gửi từ form; id rỗng = tạo mới. */
export type AccountInput = Omit<Account, "price"> & { price: string; recordRevenue?: boolean };

export type Config = {
  services: string;
  notifyHour: number;
  remindDays: string;
  weeklyEnabled: boolean;
  weeklyDay: number;
  monthlyEnabled: boolean;
  monthlyDay: number;
  emailEnabled: boolean;
  emailProvider: "cloudflare" | "resend";
  emailTo: string;
  emailFrom: string;
  resendApiKey: string;
  zaloEnabled: boolean;
  zaloToken: string;
  zaloChatId: string;
  zaloApiBase: string;
  appUrl: string;
};

export type LogRow = { id: number; time: string; type: string; channel: string; result: string; detail: string };

export type AccountFilter = "all" | "expired" | "week" | "month8" | "month30" | "ok" | "cancelled";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };
