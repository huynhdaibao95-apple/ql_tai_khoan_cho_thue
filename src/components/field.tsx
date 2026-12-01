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
