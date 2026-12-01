import { getCloudflareContext } from "@opennextjs/cloudflare";

export const getDb = () => getCloudflareContext().env.DB;
export const getEmail = () => getCloudflareContext().env.EMAIL;
