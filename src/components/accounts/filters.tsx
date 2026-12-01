"use client";

import { SearchIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { control, selectControl } from "@/components/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export function Filters({ q, filter, service, services }: { q: string; filter: string; service: string; services: string[] }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ q, filter, service });

  const apply = (patch: Partial<typeof latest.current>, delay = 0) => {
    Object.assign(latest.current, patch);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const v = latest.current;
      const p = new URLSearchParams();
      if (v.q.trim()) p.set("q", v.q.trim());
      if (v.filter !== "all") p.set("filter", v.filter);
      if (v.service) p.set("service", v.service);
      start(() => router.replace(`${path}${p.size ? "?" + p : ""}`, { scroll: false }));
    }, delay);
  };

  return (
    <div className="grid grid-cols-2 gap-2 sm:flex" aria-busy={pending}>
      <div className="relative col-span-2 sm:flex-1">
        <SearchIcon className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
        <Input
          type="search"
          className={`${control} pl-9`}
          aria-label="Tìm kiếm"
          placeholder="Tìm tài khoản, khách hàng, SĐT..."
          defaultValue={q}
          onChange={(e) => apply({ q: e.target.value }, 350)}
        />
      </div>
      <NativeSelect className={`${selectControl} sm:w-48`} aria-label="Trạng thái" defaultValue={filter} onChange={(e) => apply({ filter: e.target.value })}>
        <NativeSelectOption value="all">Mọi trạng thái</NativeSelectOption>
        <NativeSelectOption value="expired">Đã quá hạn</NativeSelectOption>
        <NativeSelectOption value="week">Trong 7 ngày</NativeSelectOption>
        <NativeSelectOption value="month30">Trong 30 ngày</NativeSelectOption>
        <NativeSelectOption value="ok">Còn trên 30 ngày</NativeSelectOption>
        <NativeSelectOption value="cancelled">Đã huỷ</NativeSelectOption>
      </NativeSelect>
      <NativeSelect className={`${selectControl} sm:w-48`} aria-label="Dịch vụ" defaultValue={service} onChange={(e) => apply({ service: e.target.value })}>
        <NativeSelectOption value="">Mọi dịch vụ</NativeSelectOption>
        {services.map((s) => <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>)}
      </NativeSelect>
    </div>
  );
}
