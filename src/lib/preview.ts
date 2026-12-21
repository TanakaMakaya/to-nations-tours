import config from "@payload-config";
import { headers } from "next/headers";
import { getPayload } from "payload";

/**
 * True when the visitor is signed in to the Payload admin (same domain, so the
 * `payload-token` cookie is sent with the request). Used so editors can view
 * draft content in live preview without exposing drafts to the public.
 */
export async function isAdminPreview(): Promise<boolean> {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: await headers() });
    return Boolean(user);
  } catch {
    return false;
  }
}
