"use client";

import { SearchIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { control } from "@/components/field";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";

const STATUS_OPTIONS = [
  { value: "all", label: "Mọi trạng thái" },
  { value: "expired", label: "Đã quá hạn" },
  { value: "week", label: "Trong 7 ngày" },
  { value: "month30", label: "Trong 30 ngày" },
  { value: "ok", label: "Còn trên 30 ngày" },
  { value: "cancelled", label: "Đã huỷ" },
];

export function Filters({ q, filter, service, services }: { q: string; filter: string; service: string; services: string[] }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [curFilter, setCurFilter] = useState(filter);
  const [curService, setCurService] = useState(service);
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

  const serviceOptions = [
    { value: "", label: "Mọi dịch vụ" },
    ...services.map((s) => ({ value: s, label: s })),
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:flex" aria-busy={pending}>
      <div className="relative col-span-2 sm:flex-1">
        <SearchIcon className="pointer-events-none absolute top-3 start-3 size-4 text-muted-foreground" />
        <Input
          type="search"
          className={`${control} ps-9`}
          aria-label="Tìm kiếm"
          placeholder="Tìm tài khoản, khách hàng, SĐT..."
          defaultValue={q}
          onChange={(e) => apply({ q: e.target.value }, 350)}
        />
      </div>
      <SearchableSelect
        className="sm:w-48"
        ariaLabel="Trạng thái"
        value={curFilter}
        options={STATUS_OPTIONS}
        searchPlaceholder="Tìm trạng thái..."
        onValueChange={(v) => {
          setCurFilter(v);
          apply({ filter: v });
        }}
      />
      <SearchableSelect
        className="sm:w-48"
        ariaLabel="Dịch vụ"
        value={curService}
        options={serviceOptions}
        searchPlaceholder="Tìm dịch vụ..."
        onValueChange={(v) => {
          setCurService(v);
          apply({ service: v });
        }}
      />
    </div>
  );
}
