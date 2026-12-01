import { cn } from "@/lib/utils";

/** Nhóm lựa chọn một trong nhiều; cuộn ngang trên màn hẹp. */
export function Segmented({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className={cn("flex max-w-full gap-1 overflow-x-auto rounded-xl bg-muted p-1", className)}>
      {children}
    </div>
  );
}

export const segment = (on: boolean) =>
  cn(
    "flex-1 shrink-0 rounded-lg px-3 py-1.5 text-center text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
    on ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground",
  );
