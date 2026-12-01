import { AppNav } from "@/components/app-nav";
import { requireUser } from "@/lib/server/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh lg:flex">
      <AppNav user={user} />
      <main className="mx-auto grid w-full max-w-6xl min-w-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-5 px-4 pt-4 pb-24 md:px-6 lg:gap-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
