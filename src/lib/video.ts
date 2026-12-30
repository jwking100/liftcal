export const MAX_VIDEO_DURATION_SECONDS = 180;
export const DEFAULT_FRAME_COUNT = 10;
/** Longest side of a frame. Keeps 4K clips under the edge function's upload limit. */
const MAX_FRAME_EDGE = 1568;

export interface VideoFrames {
  frames: string[];
  durationSeconds: number;
}

/**
 * Loads a video (local File or a same-origin/CORS-enabled URL) and grabs
 * `frameCount` JPEG frames spread evenly across its duration. Claude's API
 * only accepts still images, so this is how "video analysis" is fed to it —
 * each result is a snapshot, not a tracked measurement.
 */
export async function extractVideoFrames(
  source: File | Blob,
  frameCount: number = DEFAULT_FRAME_COUNT,
): Promise<VideoFrames> {
  const objectUrl = URL.createObjectURL(source);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = objectUrl;

  try {
    await waitFor(video, "loadedmetadata", "Could not read that video");

    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("Could not read video duration");
    }
    if (duration > MAX_VIDEO_DURATION_SECONDS) {
      throw new Error(`Please use a clip under ${Math.round(MAX_VIDEO_DURATION_SECONDS / 60)} minutes`);
    }

    const canvas = document.createElement("canvas");
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const scale = Math.min(1, MAX_FRAME_EDGE / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process video frames");

    const frames: string[] = [];
    for (let i = 0; i < frameCount; i++) {
      const t = ((i + 0.5) / frameCount) * duration;
      await seekTo(video, t);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(canvas.toDataURL("image/jpeg", 0.75));
    }

    return { frames, durationSeconds: duration };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function waitFor(video: HTMLVideoElement, event: "loadedmetadata", failureMessage: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const onEvent = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error(failureMessage));
    };
    const cleanup = () => {
      video.removeEventListener(event, onEvent);
      video.removeEventListener("error", onError);
    };
    video.addEventListener(event, onEvent, { once: true });
    video.addEventListener("error", onError, { once: true });
  });
}

function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("Could not read a video frame"));
    };
    const cleanup = () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    video.currentTime = time;
  });
}
