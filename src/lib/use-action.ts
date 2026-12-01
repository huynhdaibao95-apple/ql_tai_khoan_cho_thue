"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "./types";

/** Gọi server action, hiện toast kết quả, giữ trạng thái đang chạy. */
export function useAction() {
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ActionResult>, ok = "Đã lưu", onSuccess?: () => void) =>
    start(async () => {
      let r: ActionResult;
      try {
        r = await action();
      } catch (e) {
        // redirect() từ server action được Next xử lý qua lỗi đặc biệt
        if (e && typeof e === "object" && "digest" in e) throw e;
        toast.error("Không kết nối được máy chủ, vui lòng thử lại");
        return;
      }
      if (!r) return;
      if (r.ok) {
        toast.success(r.message ?? ok);
        onSuccess?.();
      } else toast.error(r.error);
    });
  return { pending, run };
}
