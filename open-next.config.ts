import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = {
  ...defineCloudflareConfig({}),
  // `pnpm build` chạy OpenNext, nên ở đây phải gọi thẳng Next.js để không lặp vô tận.
  buildCommand: "pnpm exec next build",
};

export default config;
