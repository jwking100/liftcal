import { FunctionsHttpError } from "@supabase/supabase-js";

/**
 * supabase-js throws a generic FunctionsHttpError for any non-2xx response —
 * the edge function's own {error: "..."} message body is only reachable via
 * error.context (the raw Response), not error.message.
 */
export async function extractFunctionErrorMessage(error: unknown, fallback = "Something went wrong"): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.clone().json();
      if (typeof body?.error === "string") return body.error;
    } catch {
      // fall through to the generic message below
    }
  }
  return error instanceof Error ? error.message : fallback;
}
