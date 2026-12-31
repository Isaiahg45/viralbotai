type RenderClip = {
  id: string;
  startTime: number;
  endTime: number;
  timelineStart: number;
  timelineEnd: number;
  volume?: number;
};

type RenderTextOverlay = {
  text: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  x?: number;
  y?: number;
  scale?: number;
};

type RenderAudioTrack = {
  blob?: Blob;
  url?: string;
  duration: number;
  volume: number;
  timelineStart: number;
  trimStart: number;
  trimEnd: number;
  lane: number;
};

type CropRegion = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type RenderEditedVideoOptions = {
  sourceFile: File;
  aspectRatio?: string;
  cropRegion?: CropRegion | null;
  clips?: RenderClip[];
  textOverlays?: RenderTextOverlay[];
  audioTracks?: RenderAudioTrack[];
  onProgress?: (progress: number, stage: string) => void;
};

const waitForEvent = <T extends Event>(target: EventTarget, eventName: string) =>
  new Promise<T>((resolve, reject) => {
    const handleSuccess = (event: Event) => {
      cleanup();
      resolve(event as T);
    };
    const handleError = () => {
      cleanup();
      reject(new Error(`Failed while waiting for ${eventName}`));
    };
    const cleanup = () => {
      target.removeEventListener(eventName, handleSuccess);
      target.removeEventListener("error", handleError);
    };

    target.addEventListener(eventName, handleSuccess, { once: true });
    target.addEventListener("error", handleError, { once: true });
  });

const sortClips = (clips: RenderClip[]) =>
  [...clips].sort((a, b) => a.timelineStart - b.timelineStart || a.timelineEnd - b.timelineEnd);

const getOutputDuration = (clips: RenderClip[], audioTracks: RenderAudioTrack[]) => {
  const clipEnd = clips[clips.length - 1]?.timelineEnd ?? 0;
  const audioEnd = audioTracks.reduce(
    (max, track) => Math.max(max, track.timelineStart + Math.max(0, track.trimEnd - track.trimStart)),
    0,
  );
  return Math.max(clipEnd, audioEnd, 0.1);
};

const getCanvasSize = (aspectRatio: string | undefined, videoWidth: number, videoHeight: number) => {
  switch (aspectRatio) {
    case "9:16":
      return { width: 720, height: 1280 };
    case "1:1":
      return { width: 960, height: 960 };
    case "16:9":
      return { width: 1280, height: 720 };
    case "4:3":
      return { width: 960, height: 720 };
    default: {
      const maxWidth = 1280;
      const scale = Math.min(1, maxWidth / Math.max(videoWidth, 1));
      return {
        width: Math.max(2, Math.round(videoWidth * scale)),
        height: Math.max(2, Math.round(videoHeight * scale)),
      };
    }
  }
};

const getActiveClip = (clips: RenderClip[], timelineTime: number) =>
  clips.find((clip) => timelineTime >= clip.timelineStart && timelineTime < clip.timelineEnd) ?? null;

const drawTextOverlays = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  textOverlays: RenderTextOverlay[],
) => {
  textOverlays.forEach((overlay) => {
    if (!overlay.text?.trim()) return;

    const fontSize = Math.max(14, Math.round((overlay.fontSize ?? 32) * (overlay.scale ?? 1)));
    const fontParts = [overlay.italic ? "italic" : "", overlay.bold ? "700" : "400", `${fontSize}px`, `"${overlay.fontFamily || "Inter"}", sans-serif`]
      .filter(Boolean)
      .join(" ");

    ctx.save();
    ctx.font = fontParts;
    ctx.fillStyle = overlay.color || "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
    ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.14));

    const x = Math.round((overlay.x ?? 0.5) * width);
    const y = Math.round((overlay.y ?? 0.1) * height);
    const lines = overlay.text.split("\n");
    const lineHeight = Math.round(fontSize * 1.2);
    const blockOffset = ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, index) => {
      const lineY = y - blockOffset + index * lineHeight;
      ctx.strokeText(line, x, lineY);
      ctx.fillText(line, x, lineY);
    });
    ctx.restore();
  });
};

export async function renderEditedVideo({
  sourceFile,
  aspectRatio,
  cropRegion,
  clips,
  textOverlays = [],
  audioTracks = [],
  onProgress,
}: RenderEditedVideoOptions): Promise<Blob> {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    throw new Error("Your browser cannot render edited previews here.");
  }

  onProgress?.(5, "Preparing editor render");

  const sourceUrl = URL.createObjectURL(sourceFile);
  const sourceVideo = document.createElement("video");
  sourceVideo.src = sourceUrl;
  sourceVideo.preload = "auto";
  sourceVideo.muted = true;
  sourceVideo.playsInline = true;

  await waitForEvent(sourceVideo, "loadedmetadata");

  const preparedClips = sortClips(
    clips && clips.length > 0
      ? clips
      : [
          {
            id: "full",
            startTime: 0,
            endTime: sourceVideo.duration,
            timelineStart: 0,
            timelineEnd: sourceVideo.duration,
            volume: 100,
          },
        ],
  );

  const preparedAudioTracks = audioTracks.filter((track) => track.url || track.blob);
  const totalDuration = getOutputDuration(preparedClips, preparedAudioTracks);
  const canvasSize = getCanvasSize(aspectRatio, sourceVideo.videoWidth, sourceVideo.videoHeight);
  const canvas = document.createElement("canvas");
  canvas.width = canvasSize.width;
  canvas.height = canvasSize.height;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    URL.revokeObjectURL(sourceUrl);
    throw new Error("Could not create render canvas.");
  }

  const audioContext = new AudioContext();
  const audioDestination = audioContext.createMediaStreamDestination();
  const sourceGain = audioContext.createGain();
  const sourceMediaNode = audioContext.createMediaElementSource(sourceVideo);
  sourceMediaNode.connect(sourceGain);
  sourceGain.connect(audioDestination);
  // Unmute AFTER createMediaElementSource — the node already redirects audio
  // away from the element's speakers, but muted=true silences the source node
  // in some browsers (Chrome), preventing clip audio from reaching the recorder.
  sourceVideo.muted = false;

  const preparedAudioElements = await Promise.all(
    preparedAudioTracks.map(async (track) => {
      // Prefer blob over url to avoid revoked object-URL issues
      const ownsUrl = !!track.blob;
      const src = track.blob ? URL.createObjectURL(track.blob) : track.url!;
      const element = new Audio(src);
      element.preload = "auto";
      // Don't set crossOrigin on blob/object URLs — it causes CORS errors
      if (src.startsWith("http") && !src.startsWith("blob:")) {
        element.crossOrigin = "anonymous";
      }
      await waitForEvent(element, "loadedmetadata");
      const gain = audioContext.createGain();
      const node = audioContext.createMediaElementSource(element);
      node.connect(gain);
      gain.connect(audioDestination);
      return { track, element, gain, ownsUrl };
    }),
  );

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioDestination.stream.getAudioTracks(),
  ]);

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
      ? "video/webm;codecs=vp8,opus"
      : "video/webm";

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 5_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const crop = cropRegion ?? { x: 0, y: 0, width: 1, height: 1 };
  let activeClipId: string | null = null;

  const seekVideo = async (time: number) => {
    if (!Number.isFinite(time)) return;
    sourceVideo.pause();
    sourceVideo.currentTime = Math.max(0, Math.min(time, sourceVideo.duration || time));
    await waitForEvent(sourceVideo, "seeked");
    try {
      await sourceVideo.play();
    } catch {
      // ignore autoplay issues inside user gesture render flow
    }
  };

  const renderFrame = (timelineTime: number) => {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const activeClip = getActiveClip(preparedClips, timelineTime);
    if (activeClip) {
      const sx = crop.x * sourceVideo.videoWidth;
      const sy = crop.y * sourceVideo.videoHeight;
      const sw = crop.width * sourceVideo.videoWidth;
      const sh = crop.height * sourceVideo.videoHeight;
      ctx.drawImage(sourceVideo, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    }

    drawTextOverlays(ctx, canvas.width, canvas.height, textOverlays);
  };

  const syncAudio = async (timelineTime: number) => {
    await Promise.all(
      preparedAudioElements.map(async ({ track, element, gain }) => {
        const duration = Math.max(0, track.trimEnd - track.trimStart);
        const relativeTime = timelineTime - track.timelineStart;
        const shouldPlay = relativeTime >= 0 && relativeTime < duration;

        if (!shouldPlay) {
          if (!element.paused) element.pause();
          return;
        }

        const desiredTime = track.trimStart + relativeTime;
        gain.gain.value = Math.max(0, Math.min(1.5, (track.volume ?? 100) / 100));

        if (Math.abs(element.currentTime - desiredTime) > 0.2) {
          element.currentTime = desiredTime;
        }

        if (element.paused) {
          try {
            await element.play();
          } catch {
            // ignore transient play errors while recorder continues
          }
        }
      }),
    );
  };

  await audioContext.resume();
  await seekVideo(preparedClips[0]?.startTime ?? 0);
  renderFrame(0);
  recorder.start(250);
  onProgress?.(12, "Rendering edited preview");

  const startTimestamp = performance.now();

  await new Promise<void>((resolve, reject) => {
    recorder.onerror = () => reject(new Error("Edited preview recording failed."));
    recorder.onstop = () => resolve();

    const step = async () => {
      const elapsed = (performance.now() - startTimestamp) / 1000;
      const timelineTime = Math.min(elapsed, totalDuration);
      const activeClip = getActiveClip(preparedClips, timelineTime);

      if (activeClip) {
        const desiredTime = activeClip.startTime + (timelineTime - activeClip.timelineStart);
        sourceGain.gain.value = Math.max(0, Math.min(1.5, (activeClip.volume ?? 100) / 100));

        if (activeClip.id !== activeClipId || Math.abs(sourceVideo.currentTime - desiredTime) > 0.18) {
          activeClipId = activeClip.id;
          await seekVideo(desiredTime);
        }
      } else {
        activeClipId = null;
        sourceVideo.pause();
      }

      await syncAudio(timelineTime);
      renderFrame(timelineTime);
      onProgress?.(Math.min(98, 12 + (timelineTime / totalDuration) * 86), "Rendering edited preview");

      if (timelineTime >= totalDuration) {
        sourceVideo.pause();
        preparedAudioElements.forEach(({ element }) => element.pause());
        recorder.stop();
        return;
      }

      requestAnimationFrame(() => {
        void step();
      });
    };

    void step();
  });

  preparedAudioElements.forEach(({ element, ownsUrl }) => {
    element.pause();
    if (ownsUrl) URL.revokeObjectURL(element.src);
  });
  audioContext.close().catch(() => undefined);
  URL.revokeObjectURL(sourceUrl);
  onProgress?.(100, "Edited preview ready");

  return new Blob(chunks, { type: mimeType });
}