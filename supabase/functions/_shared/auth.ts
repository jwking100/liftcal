import { createClient } from "npm:@supabase/supabase-js@2";
import { json } from "./http.ts";

/**
 * Requires a real signed-in user. The platform's verify_jwt check alone is not
 * enough, because the public anon key can satisfy it.
 */
type Quota = "form_check" | "photo_scan" | "video_fetch";
type Auth = { error: Response } | { useQuota(kind: Quota): Promise<Response | null> };

export async function requireUser(req: Request): Promise<Auth> {
  const authorization = req.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  const client = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authorization } } },
  );

  const { data, error } = token
    ? await client.auth.getUser(token)
    : { data: { user: null }, error: null };
  if (error || !data.user) return { error: json({ error: "Please sign in to use this feature" }, 401) };

  return {
    /** Counts one use against today's allowance. Returns a response if refused. */
    async useQuota(kind) {
      const { data: allowed, error } = await client.rpc("consume_ai_quota", { p_kind: kind });
      // Fail closed: if usage cannot be counted, do not spend money.
      if (error) {
        console.error("quota check failed:", error.message);
        return json({ error: "This feature is temporarily unavailable" }, 503);
      }
      return allowed ? null : json({ error: "Daily limit reached. Please try again tomorrow." }, 429);
    },
  };
}
