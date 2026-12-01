import { AppNav } from "@/components/app-nav";
import { requireUser } from "@/lib/server/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh lg:flex">
      <AppNav user={user} />
      <main className="mx-auto grid w-full max-w-6xl min-w-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-4 p-4 pb-28 lg:p-8">{children}</main>
    </div>
  );
}
