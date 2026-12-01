import { getCloudflareContext } from "@opennextjs/cloudflare";

export const getDb = () => getCloudflareContext().env.DB;
