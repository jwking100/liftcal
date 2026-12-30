import { requireUser } from "../_shared/auth.ts";
import { corsHeaders, readJson, readLimited } from "../_shared/http.ts";
import { safeFetch } from "../_shared/safeFetch.ts";

const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // keep the base64 JSON response well under function limits
const FETCH_TIMEOUT_MS = 20_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireUser(req);
    if ("error" in auth) return auth.error;

    const input = await readJson(req, 4 * 1024);
    if ("error" in input) return input.error;
    const { url } = input.body;

    if (!url || typeof url !== "string") {
      return new Response(JSON.stringify({ error: "Missing 'url' in request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return new Response(JSON.stringify({ error: "That doesn't look like a valid URL" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (parsed.protocol !== "https:") {
      return new Response(JSON.stringify({ error: "Only https:// video links are supported" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const refused = await auth.useQuota("video_fetch");
    if (refused) return refused;

    // One timeout covering redirects, headers and the whole download.
    const signal = AbortSignal.timeout(FETCH_TIMEOUT_MS);

    let response: Response | null;
    try {
      response = await safeFetch(parsed, signal);
    } catch {
      return new Response(JSON.stringify({ error: "Could not reach that URL" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!response) {
      return new Response(JSON.stringify({ error: "That URL isn't allowed" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!response.ok) {
      return new Response(JSON.stringify({ error: `That URL returned an error (${response.status})` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const contentType = response.headers.get("content-type") ?? "application/octet-stream";
    if (!contentType.startsWith("video/") && !contentType.startsWith("application/octet-stream")) {
      return new Response(
        JSON.stringify({ error: "That link doesn't point directly to a video file" }),
        { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const bytes = await readLimited(response, MAX_VIDEO_BYTES);
    if (!bytes) {
      return new Response(
        JSON.stringify({ error: "That video is too large — please use a clip under 15MB" }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const base64 = btoa(binary);

    return new Response(JSON.stringify({ dataUrl: `data:${contentType};base64,${base64}` }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("proxy-video error:", error);
    return new Response(JSON.stringify({ error: "Unexpected error fetching that video" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
