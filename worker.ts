/* Entry của Worker: phục vụ Next.js (build bởi OpenNext) và chạy cron nhắc hạn. */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore: file được sinh ra khi chạy `opennextjs-cloudflare build`
import handler from "./.open-next/worker.js";
import { runScheduled } from "./src/lib/server/notify";

const worker = {
  fetch: handler.fetch,
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runScheduled(env.DB, new Date(controller.scheduledTime), env.EMAIL));
  },
} satisfies ExportedHandler<CloudflareEnv>;

export default worker;
