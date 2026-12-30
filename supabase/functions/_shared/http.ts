export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** Reads a body, giving up as soon as it passes maxBytes. Returns null if it does. */
export async function readLimited(
  source: Request | Response,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const declared = Number(source.headers.get("content-length") ?? "0");
  if (declared > maxBytes) {
    await source.body?.cancel();
    return null;
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  if (source.body) {
    const reader = source.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

/** A size-capped JSON object from the request, or the error response to send. */
export async function readJson(
  req: Request,
  maxBytes: number,
): Promise<{ body: Record<string, unknown> } | { error: Response }> {
  const bytes = await readLimited(req, maxBytes);
  if (!bytes) return { error: json({ error: "That upload is too large" }, 413) };
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes));
    if (body && typeof body === "object") return { body };
  } catch {
    // fall through
  }
  return { error: json({ error: "Invalid request" }, 400) };
}

/** Accepts only the image types the AI provider reads, up to about 5MB each. */
export function parseImageDataUrl(dataUrl: unknown): { mediaType: string; base64: string } | null {
  if (typeof dataUrl !== "string" || dataUrl.length > 7_000_000) return null;
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  return match ? { mediaType: match[1], base64: match[2] } : null;
}
