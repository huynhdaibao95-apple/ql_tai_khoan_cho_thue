"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-2xl border bg-card px-4 py-12 text-center">
      <p className="font-semibold">Không tải được dữ liệu</p>
      <p className="text-sm text-muted-foreground">Kiểm tra kết nối hoặc cấu hình database rồi thử lại.</p>
      <Button size="lg" onClick={reset}>Thử lại</Button>
    </div>
  );
}
