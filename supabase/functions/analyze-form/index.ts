import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ANTHROPIC_MODEL = "claude-haiku-4-5-20251001";
const ANTHROPIC_VERSION = "2023-06-01";
const MAX_FRAMES = 14;

const ANALYZE_TOOL = {
  name: "report_form_check",
  description: "Report form-check feedback for a sequence of video frames of a lift.",
  input_schema: {
    type: "object",
    properties: {
      summary: {
        type: "string",
        description: "A 2-3 sentence overall assessment of the lifter's form across the clip.",
      },
      observations: {
        type: "array",
        description:
          "One entry per frame (in the same order given), describing what's visible in that frame. " +
          "If multiple frames clearly show the same rep, say so instead of inventing distinct reps.",
        items: {
          type: "object",
          properties: {
            frame: { type: "number", description: "1-based index of the frame this observation is about." },
            note: { type: "string", description: "A concise observation about body position/technique in this frame." },
          },
          required: ["frame", "note"],
        },
      },
      cues: {
        type: "array",
        description: "Up to 3 concrete, prioritized coaching cues to improve the lifter's form.",
        items: { type: "string" },
      },
    },
    required: ["summary", "observations", "cues"],
  },
};

function parseDataUrl(dataUrl: string): { mediaType: string; base64: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mediaType: match[1], base64: match[2] };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { exercise, frames } = await req.json();

    if (typeof exercise !== "string" || !exercise.trim()) {
      return new Response(JSON.stringify({ error: "Missing 'exercise' in request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!Array.isArray(frames) || frames.length === 0) {
      return new Response(JSON.stringify({ error: "No video frames were provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (frames.length > MAX_FRAMES) {
      return new Response(JSON.stringify({ error: `Too many frames (max ${MAX_FRAMES})` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsedFrames = frames.map((frame: unknown) =>
      typeof frame === "string" ? parseDataUrl(frame) : null,
    );
    if (parsedFrames.some((frame) => !frame)) {
      return new Response(JSON.stringify({ error: "One or more frames were not valid images" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) {
      return new Response(JSON.stringify({ error: "AI provider is not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const imageContent = parsedFrames.flatMap((frame, index) => [
      { type: "text", text: `Frame ${index + 1} of ${parsedFrames.length}:` },
      {
        type: "image",
        source: { type: "base64", media_type: frame!.mediaType, data: frame!.base64 },
      },
    ]);

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": ANTHROPIC_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 1024,
        system:
          "You are an experienced strength coach reviewing a lifter's form from a short video. You are shown " +
          "still frames sampled evenly across the clip, in chronological order — not individually tracked reps, " +
          "so judge depth, bar path, and joint position from what's visible in each still, and say when frames " +
          "look like the same moment rather than inventing distinct reps. Be specific and encouraging, and call " +
          "out safety issues (e.g. rounded back, knee valgus) first if present. Always call report_form_check.",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: `Exercise: ${exercise}. Review these frames for form.` },
              ...imageContent,
            ],
          },
        ],
        tools: [ANALYZE_TOOL],
        tool_choice: { type: "tool", name: "report_form_check" },
      }),
    });

    if (response.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Anthropic API error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "Failed to analyze video" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const toolUse = data.content?.find((block) => block.type === "tool_use");

    if (!toolUse?.input) {
      return new Response(JSON.stringify({ error: "Could not analyze that video" }), {
        status: 422,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(toolUse.input), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("analyze-form error:", error);
    return new Response(JSON.stringify({ error: "Unexpected error analyzing video" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
