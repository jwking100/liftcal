import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ANTHROPIC_MODEL = "claude-haiku-4-5-20251001";
const ANTHROPIC_VERSION = "2023-06-01";
const MAX_FRAMES = 14;

// Strict, competition-style rep standards (full range of motion both ends,
// no shortcuts) for common functional-fitness movements. Keyed by lowercase
// exercise name, with a few common aliases. Grounded in the points-of-
// performance and finish criteria published in CrossFit's Level 1 Training
// Guide for the movements it covers, rewritten here in original wording.
// Anything not listed falls back to GENERIC_STANDARD.
const REP_STANDARDS: Record<string, string> = {
  "squat": "Hip crease drops below the top of the knee at the bottom, with heels staying down and knees tracking in line with the toes; finishes at full hip and knee extension (standing tall). No-rep: insufficient depth, heels lifting, or incomplete extension at the top.",
  "back squat": "Hip crease drops below the top of the knee at the bottom with the bar held on the back, heels staying down and knees tracking in line with the toes; finishes at full hip and knee extension. No-rep: insufficient depth, or incomplete extension at the top.",
  "front squat": "Hip crease drops below the top of the knee at the bottom with the bar in the front rack and elbows up; finishes at full hip and knee extension. No-rep: insufficient depth, elbows dropping, or incomplete extension at the top.",
  "overhead squat": "Hip crease drops below the top of the knee at the bottom with the bar locked out overhead and over the middle of the foot; finishes at full hip and knee extension with the bar still locked out overhead. No-rep: insufficient depth, the bar drifting forward, or losing overhead lockout.",
  "deadlift": "The bar stays in contact with the legs throughout as the hips and shoulders rise together, with the lumbar curve maintained; finishes at full hip and knee extension with the bar over the middle of the foot. No-rep: the bar losing contact with the legs, loss of the neutral spine, or incomplete extension at the top.",
  "sumo deadlift high pull": "From a wider stance, the hips and legs accelerate the bar first; only once the hips are fully extended do the shoulders shrug and the arms pull, elbows high and outside, finishing with the bar pulled up to the collarbone. No-rep: the arms bending or shoulders shrugging before the hips are fully extended, or incomplete extension at the top.",
  "strict press": "The bar presses from the front rack to full overhead lockout using only the arms and shoulders, finishing over the middle of the foot — no dip or drive from the legs or hips. No-rep: incomplete overhead lockout, or visible leg drive/hip dip.",
  "overhead press": "The bar presses from the front rack to full overhead lockout using only the arms and shoulders, finishing over the middle of the foot — no dip or drive from the legs or hips. No-rep: incomplete overhead lockout, or visible leg drive/hip dip.",
  "push press": "A short dip of the hips and knees, torso staying upright, drives the bar overhead in one motion; finishes at full hip, knee, and arm extension with the bar over the middle of the foot. No-rep: pressing before the hips fully extend, or incomplete lockout at the top.",
  "push jerk": "After the dip-and-drive, the lifter presses under the bar into a partial overhead squat, then stands up; finishes at full hip, knee, and arm extension with the bar locked out overhead. No-rep: lack of full hip extension in the drive, an inactive overhead position, or standing before the bar is fully locked out.",
  "bench press": "The bar touches the chest under control, then presses to full elbow lockout directly over the shoulders. No-rep: the bar doesn't reach the chest, elbows don't fully lock out, or the hips lift off the bench.",
  "power clean": "The bar is pulled from the floor and received in the front rack above parallel, with full hip and knee extension (triple extension) completed before the catch. No-rep: catching below parallel (a squat clean), or extension clearly incomplete before the catch.",
  "squat clean": "The bar is received in the front rack at or below parallel after full triple extension, then stood up to full hip/knee lockout. No-rep: incomplete extension before the catch, or failing to stand the bar up to full lockout.",
  "clean and jerk": "Clean: bar received in the front rack after full triple extension. Jerk: bar driven overhead to full lockout with feet landing stably, then recovered to standing with the bar locked out overhead. No-rep: incomplete extension on the clean, or incomplete overhead lockout/recovery on the jerk.",
  "medicine-ball clean": "The ball is deadlifted from between the feet, then the hips extend rapidly and the arms pull under (not curl) to bring the ball to the chest in a front-rack catch; finishes by standing to full hip and knee extension with the ball held at the chest. No-rep: curling the ball up with the arms instead of pulling under it, or not standing to full extension.",
  "medicine ball clean": "The ball is deadlifted from between the feet, then the hips extend rapidly and the arms pull under (not curl) to bring the ball to the chest in a front-rack catch; finishes by standing to full hip and knee extension with the ball held at the chest. No-rep: curling the ball up with the arms instead of pulling under it, or not standing to full extension.",
  "snatch": "The bar travels from the floor to overhead in one continuous motion — hips and shoulders rising together, then the hips extending rapidly into a shrug and pull-under — and is received at the bottom of an overhead squat. Finishes at full hip, knee, and arm extension with the bar locked out over the middle of the foot. No-rep: receiving before full extension underneath, or incomplete lockout at the finish.",
  "power snatch": "The bar travels from the floor to overhead in one continuous motion and is received above parallel with full triple extension completed before the catch. Finishes at full hip, knee, and arm extension with the bar locked out over the middle of the foot. No-rep: catching below parallel, or incomplete lockout at the finish.",
  "pull-up": "Starts from a full dead hang with arms extended; the rep finishes when the chin clearly passes above the bar, then returns to full arm extension before the next rep. No-rep: chin not clearing the bar, or not returning to full extension at the bottom.",
  "chest-to-bar pull-up": "Starts from a full dead hang with arms extended; the rep finishes when the chest makes contact with the bar, then returns to full arm extension before the next rep. No-rep: chest not reaching the bar, or not returning to full extension at the bottom.",
  "muscle-up": "From a hang, the rings or bar are pulled to the chest while leaning back, elbows staying close to the body through the transition over support; finishes at full arm extension above the rings/bar. No-rep: not pulling high enough before transitioning, flared elbows, or incomplete lockout at the top.",
  "handstand push-up": "Head touches the ground (or target) at the bottom; finishes at full lockout of the arms and hips at the top with the heels staying on the wall. No-rep: insufficient depth, or incomplete lockout at the top.",
  "thruster": "Combines a front squat and a push press: hip crease drops below the top of the knee on the way down, then the hips and knees extend rapidly and the bar is pressed to full overhead lockout in one continuous motion. No-rep: insufficient squat depth, pressing before the hips fully extend, or incomplete overhead lockout.",
  "wall ball": "Hip crease drops below the top of the knee at the bottom; ball makes contact at or above the target on the way up, then is caught and controlled. No-rep: insufficient squat depth, or the ball not reaching target height.",
  "kettlebell swing": "The kettlebell reaches at least eye level (or is fully locked out overhead for the American variant) with full hip extension at the top. No-rep: insufficient height, or hips not reaching full extension.",
  "box jump": "Both feet land on top of the box with hips reaching full, open extension (standing tall) before stepping or jumping back down. No-rep: hips not fully opening at the top.",
  "toes-to-bar": "Legs are fully extended at the bottom (dead hang); toes make contact with the bar at the top. No-rep: toes don't reach the bar, or no full extension at the bottom.",
};

const GENERIC_STANDARD =
  "No specific competition standard is defined for this exercise — judge general technique: a controlled, " +
  "full range of motion at both ends of the rep, stable joint positions (no excessive knee valgus or spinal " +
  "rounding), and consistent tempo across reps.";

function getRepStandard(exercise: string): string {
  const key = exercise.trim().toLowerCase();
  return REP_STANDARDS[key] ?? GENERIC_STANDARD;
}

const IDENTIFY_TOOL = {
  name: "identify_exercise",
  description: "Identify which weightlifting or functional-fitness exercise is being performed across a sequence of video frames.",
  input_schema: {
    type: "object",
    properties: {
      exercise: {
        type: "string",
        description: "Your best-guess exercise name, in common weightlifting/functional-fitness terminology (e.g. 'back squat', 'deadlift', 'strict press', 'pull-up', 'thruster').",
      },
      confident: {
        type: "boolean",
        description: "True only if the exercise is clearly and unambiguously identifiable from what's visible across the frames. False if the movement is unclear, could be confused with a similar exercise, or isn't fully shown.",
      },
      reason: {
        type: "string",
        description: "One sentence on what you saw that led to this identification, or what makes you uncertain.",
      },
    },
    required: ["exercise", "confident", "reason"],
  },
};

const ANALYZE_TOOL = {
  name: "report_form_check",
  description: "Report form-check feedback, graded per frame against a rep standard, for a sequence of video frames of a lift.",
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
          "One entry per frame (in the same order given), describing what's visible and grading it against the " +
          "given rep standard. If multiple frames clearly show the same rep, say so instead of inventing distinct reps.",
        items: {
          type: "object",
          properties: {
            frame: { type: "number", description: "1-based index of the frame this observation is about." },
            rating: {
              type: "string",
              enum: ["green", "yellow", "red"],
              description:
                "green = clearly meets the rep standard (good rep); yellow = borderline, a minor fault but close; " +
                "red = clearly fails the standard (no-rep) or shows a safety issue.",
            },
            note: {
              type: "string",
              description: "A concise observation about body position/technique in this frame, citing which part of the standard was or wasn't met.",
            },
          },
          required: ["frame", "rating", "note"],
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
    const { exercise: rawExercise, frames } = await req.json();
    const providedExercise = typeof rawExercise === "string" ? rawExercise.trim() : "";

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

    let exercise = providedExercise;

    if (!exercise) {
      const identifyResponse = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": ANTHROPIC_VERSION,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: ANTHROPIC_MODEL,
          max_tokens: 512,
          system:
            "You are looking at still frames sampled evenly from a video of someone performing a weightlifting " +
            "or functional-fitness exercise. Identify which specific exercise is being performed. Only mark " +
            "yourself confident if the equipment, body position, and movement pattern clearly and unambiguously " +
            "indicate one specific exercise; if the frames are unclear, show an unfamiliar movement, or could be " +
            "confused with a similar lift, mark yourself not confident rather than guessing. Always call " +
            "identify_exercise.",
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: "Identify the exercise shown in these frames." },
                ...imageContent,
              ],
            },
          ],
          tools: [IDENTIFY_TOOL],
          tool_choice: { type: "tool", name: "identify_exercise" },
        }),
      });

      if (identifyResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!identifyResponse.ok) {
        const errorText = await identifyResponse.text();
        console.error("Anthropic API error (identify):", identifyResponse.status, errorText);
        return new Response(JSON.stringify({ error: "Failed to analyze video" }), {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const identifyData = await identifyResponse.json();
      const identifyToolUse = identifyData.content?.find((block) => block.type === "tool_use");

      if (!identifyToolUse?.input) {
        return new Response(JSON.stringify({ error: "Could not identify the exercise in that video" }), {
          status: 422,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { exercise: guessedExercise, confident, reason } = identifyToolUse.input;

      if (!confident || typeof guessedExercise !== "string" || !guessedExercise.trim()) {
        return new Response(
          JSON.stringify({
            needsExercise: true,
            suggestedExercise: typeof guessedExercise === "string" ? guessedExercise : undefined,
            reason: typeof reason === "string" ? reason : undefined,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      exercise = guessedExercise.trim();
    }

    const standard = getRepStandard(exercise);

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": ANTHROPIC_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 1536,
        system:
          "You are a strict competition judge reviewing a lifter's form from a short video, in the style of a " +
          "functional-fitness rep judge. You are shown still frames sampled evenly across the clip, in " +
          "chronological order — not individually tracked reps, so judge depth, lockout, and joint position from " +
          "what's visible in each still, and say when frames look like the same moment rather than inventing " +
          "distinct reps. Grade every frame against this specific rep standard for the exercise:\n\n" +
          `"${standard}"\n\n` +
          "For each frame assign a traffic-light rating — green (clearly meets the standard, a good rep), yellow " +
          "(borderline, a minor fault but close), or red (clearly fails the standard — a no-rep — or a safety " +
          "issue) — and say in the note which part of the standard was or wasn't met. Call out safety issues " +
          "(e.g. rounded back, knee valgus) first if present. Always call report_form_check.",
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

    return new Response(
      JSON.stringify({
        ...toolUse.input,
        standard,
        identifiedExercise: providedExercise ? undefined : exercise,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("analyze-form error:", error);
    return new Response(JSON.stringify({ error: "Unexpected error analyzing video" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
