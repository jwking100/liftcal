import { useRef, useState } from "react";
import { FileVideo, Link2, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { extractFunctionErrorMessage } from "@/lib/edgeFunctionError";
import { extractVideoFrames, DEFAULT_FRAME_COUNT } from "@/lib/video";
import { cn } from "@/lib/utils";
import { FormCheckResultCard } from "./FormCheckResultCard";
import type { FormCheckResult } from "./types";

type Mode = "file" | "url";

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

export function FormCheckTab() {
  const [mode, setMode] = useState<Mode>("file");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [result, setResult] = useState<FormCheckResult | null>(null);
  const [firstFrame, setFirstFrame] = useState<string | null>(null);
  const [pendingFrames, setPendingFrames] = useState<string[] | null>(null);
  const [confirmExercise, setConfirmExercise] = useState("");
  const [confirmReason, setConfirmReason] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const runAnalysis = async (frames: string[], exercise?: string) => {
    setStatusMessage("Analyzing form…");
    const { data, error } = await supabase.functions.invoke("analyze-form", {
      body: exercise ? { exercise, frames } : { frames },
    });
    if (error) throw new Error(await extractFunctionErrorMessage(error, "Could not analyze that video"));
    if (data?.error) throw new Error(data.error);

    if (data?.needsExercise) {
      setPendingFrames(frames);
      setConfirmExercise(typeof data.suggestedExercise === "string" ? data.suggestedExercise : "");
      setConfirmReason(
        typeof data.reason === "string"
          ? data.reason
          : "Couldn't confidently identify the exercise from the video — enter it below to continue.",
      );
      return;
    }

    setPendingFrames(null);
    setResult(data as FormCheckResult);
    toast.success("Form check ready");
  };

  const handleAnalyze = async () => {
    if (mode === "file" && !file) {
      toast.error("Choose a video file to upload");
      return;
    }
    if (mode === "url" && !url.trim()) {
      toast.error("Paste a video URL");
      return;
    }

    setAnalyzing(true);
    setResult(null);
    setPendingFrames(null);
    try {
      let source: File | Blob;

      if (mode === "file") {
        source = file!;
      } else {
        setStatusMessage("Fetching video…");
        const { data, error } = await supabase.functions.invoke("proxy-video", {
          body: { url: url.trim() },
        });
        if (error) throw new Error(await extractFunctionErrorMessage(error, "Could not fetch that video"));
        if (data?.error) throw new Error(data.error);
        if (typeof data?.dataUrl !== "string") throw new Error("Could not fetch that video");
        source = await dataUrlToBlob(data.dataUrl);
      }

      setStatusMessage("Extracting frames…");
      const { frames } = await extractVideoFrames(source, DEFAULT_FRAME_COUNT);
      setFirstFrame(frames[0] ?? null);

      await runAnalysis(frames);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not analyze that video");
    } finally {
      setAnalyzing(false);
      setStatusMessage("");
    }
  };

  const handleConfirmExercise = async () => {
    if (!pendingFrames || !confirmExercise.trim()) return;
    setAnalyzing(true);
    try {
      await runAnalysis(pendingFrames, confirmExercise.trim());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not analyze that video");
    } finally {
      setAnalyzing(false);
      setStatusMessage("");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Form Check</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Upload a short clip (under 3 minutes) and Claude will identify the exercise, sample frames across
            the clip, grade each one against a strict competition-style rep standard (full depth, full lockout,
            etc.), and flag good reps, borderline reps, and no-reps in a traffic-light breakdown. This is AI
            visual judgment on sampled stills, not measured bar-path tracking.
          </p>

          <div className="flex items-center gap-1 rounded-md border border-border/60 p-1 w-fit">
            <Button
              size="sm"
              variant={mode === "file" ? "default" : "ghost"}
              className="h-8"
              onClick={() => setMode("file")}
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Upload file
            </Button>
            <Button
              size="sm"
              variant={mode === "url" ? "default" : "ghost"}
              className="h-8"
              onClick={() => setMode("url")}
            >
              <Link2 className="mr-1.5 h-3.5 w-3.5" />
              Paste URL
            </Button>
          </div>

          {mode === "file" ? (
            <div className="space-y-2">
              <input
                ref={inputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <Button variant="secondary" onClick={() => inputRef.current?.click()}>
                <FileVideo className="mr-2 h-4 w-4" />
                {file ? file.name : "Choose video file"}
              </Button>
            </div>
          ) : (
            <div className="max-w-md space-y-2">
              <Label htmlFor="form-check-url">Video URL</Label>
              <Input
                id="form-check-url"
                type="url"
                placeholder="https://example.com/my-lift.mp4"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                A direct link to a video file (.mp4, .mov, …) — not a YouTube/Instagram page link.
              </p>
            </div>
          )}

          <Button onClick={handleAnalyze} disabled={analyzing} className={cn(analyzing && "cursor-wait")}>
            {analyzing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {statusMessage || "Analyzing…"}
              </>
            ) : (
              "Analyze form"
            )}
          </Button>
        </CardContent>
      </Card>

      {firstFrame && !result && !pendingFrames && !analyzing && (
        <img
          src={firstFrame}
          alt="First extracted video frame"
          className="max-h-48 rounded-md border border-border/60 object-contain"
        />
      )}

      {pendingFrames && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base">Which exercise is this?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{confirmReason}</p>
            <div className="max-w-xs space-y-2">
              <Label htmlFor="form-check-confirm-exercise">Exercise</Label>
              <Input
                id="form-check-confirm-exercise"
                value={confirmExercise}
                onChange={(e) => setConfirmExercise(e.target.value)}
                placeholder="e.g. Back Squat"
              />
            </div>
            <Button onClick={handleConfirmExercise} disabled={analyzing || !confirmExercise.trim()}>
              {analyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {statusMessage || "Analyzing…"}
                </>
              ) : (
                "Continue"
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {result && <FormCheckResultCard result={result} />}
    </div>
  );
}
