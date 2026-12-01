import { Badge } from "@/components/ui/badge";
import type { Tone } from "@/lib/format";
import { cn } from "@/lib/utils";

const tones: Record<Tone, string> = {
  red: "bg-danger-soft text-destructive",
  amber: "bg-warning-soft text-warning",
  blue: "bg-accent text-accent-foreground",
  green: "bg-success-soft text-success",
  gray: "bg-muted text-muted-foreground",
};

export function StatusBadge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <Badge className={cn("h-6 text-xs", tones[tone])}>{children}</Badge>;
}
