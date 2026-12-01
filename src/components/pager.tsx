import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Pager({ page, pages, total, href }: {
  page: number; pages: number; total: number; href: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const link = (to: number, label: string, children: React.ReactNode) =>
    to < 1 || to > pages ? (
      <Button variant="outline" size="lg" disabled aria-label={label}>{children}</Button>
    ) : (
      <Button variant="outline" size="lg" asChild>
        <Link href={href(to)} aria-label={label} scroll={false}>{children}</Link>
      </Button>
    );
  return (
    <nav aria-label="Phân trang" className="flex items-center justify-center gap-3">
      {link(page - 1, "Trang trước", <ChevronLeftIcon />)}
      <span className="text-sm text-muted-foreground">Trang {page}/{pages} · {total} tài khoản</span>
      {link(page + 1, "Trang sau", <ChevronRightIcon />)}
    </nav>
  );
}
