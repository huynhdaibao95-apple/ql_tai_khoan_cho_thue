import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Nhãn bọc ô nhập: bấm vào nhãn là focus, không cần id. */
export function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <Label className={cn("grid content-start gap-1.5 text-xs font-medium text-muted-foreground", className)}>
      {label}
      <span className="grid text-foreground">{children}</span>
    </Label>
  );
}

export const control = "h-10 bg-card";
export const selectControl = "w-full [&_select]:h-10 [&_select]:bg-card [&_select]:text-base md:[&_select]:text-sm";

/** Ô nhập tiền tự động thêm dấu phân tách hàng nghìn (vd: 280.000). */
export function MoneyInput({
  value,
  onValueChange,
  placeholder = "0",
  className,
}: {
  value: string;
  onValueChange: (digits: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const digits = value.replace(/[^\d]/g, "");
  const display = digits ? Number(digits).toLocaleString("vi-VN") : "";
  return (
    <div className="relative">
      <Input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        className={cn(control, "font-lexend pe-8 tabular-nums", className)}
        value={display}
        onChange={(e) => onValueChange(e.target.value.replace(/[^\d]/g, ""))}
      />
      <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs font-medium text-muted-foreground">
        đ
      </span>
    </div>
  );
}
