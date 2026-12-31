import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import {
  Check,
  ChevronLeft,
  Copy,
  Crop,
  Maximize2,
  Move,
  Music,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  SkipBack,
  SkipForward,
  Trash2,
  Type,
  Volume2,
  X,
  Captions,
  Loader2,
} from "lucide-react";


const MIN_CLIP_DURATION = 0.5;
const MIN_CROP_SIZE = 0.12;
const PIXELS_PER_SECOND = 40;
const TIMELINE_LEAD_PADDING = 88;

const SplitIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M8 4H6C5.44772 4 5 4.44772 5 5V19C5 19.5523 5.44772 20 6 20H8"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M16 4H18C18.5523 4 19 4.44772 19 5V19C19 19.5523 18.5523 20 18 20H16"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <line
      x1="12"
      y1="3"
      x2="12"
      y2="21"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="2 3"
    />
  </svg>
);

const GOOGLE_FONTS = [
  "Inter", "Roboto", "Open Sans", "Montserrat", "Poppins", "Lato", "Oswald",
  "Raleway", "Playfair Display", "Bebas Neue", "Lobster", "Pacifico",
  "Dancing Script", "Permanent Marker", "Bangers", "Abril Fatface",
  "Righteous", "Fredoka One", "Caveat", "Satisfy",
];

// Load Google Fonts dynamically
const loadedFonts = new Set<string>();
const loadGoogleFont = (font: string) => {
  if (loadedFonts.has(font)) return;
  loadedFonts.add(font);
  const link = document.createElement("link");
  link.href = `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, "+")}:wght@400;700;900&display=swap`;
  link.rel = "stylesheet";
  document.head.appendChild(link);
};

// Preload the first few fonts
GOOGLE_FONTS.slice(0, 6).forEach(loadGoogleFont);

const TEXT_COLORS = [
  "#FFFFFF", "#000000", "#FF0000", "#FF6600", "#FFFF00", "#00FF00",
  "#00FFFF", "#0066FF", "#9900FF", "#FF00FF", "#FF69B4", "#808080",
];

interface TextOverlay {
  id: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  // Position as percentage of video dimensions (0-1)
  x: number;
  y: number;
  // Scale factor (1 = base size)
  scale: number;
}

interface Clip {
  id: string;
  startTime: number;
  endTime: number;
  timelineStart: number;
  timelineEnd: number;
  volume: number;
  frames: string[];
}

interface AudioTrack {
  id: string;
  name: string;
  blob: Blob;
  url: string;
  duration: number; // full source duration
  volume: number;
  timelineStart: number; // where on the timeline this track starts
  trimStart: number; // source offset start
  trimEnd: number; // source offset end
  lane: number; // vertical lane (0-based), tracks on different lanes can overlap in time
}

const AUDIO_LANE_HEIGHT = 44; // px per audio lane (h-10 = 40px + 4px gap)

interface VideoEditorProps {
  videoFile: File;
  onClose: () => void;
  onApply: (data: {
    trimStart: string;
    trimEnd: string;
    aspectRatio: string;
    cropRegion: CropRegion;
    clips: Clip[];
    textOverlays: TextOverlay[];
    audioTracks: AudioTrack[];
  }) => void;
  initialTrimStart?: string;
  initialTrimEnd?: string;
  initialAspectRatio?: string;
  initialCropRegion?: CropRegion;
  initialClips?: Clip[];
  initialTextOverlays?: TextOverlay[];
  initialAudioTracks?: AudioTrack[];
}

type PanelTab = "crop" | "volume" | "captions" | "text" | null;
type CropHandle = "move" | "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

interface CropRegion {
  x: number; // 0-1 normalized
  y: number;
  width: number;
  height: number;
}

interface VideoDimensions {
  width: number;
  height: number;
}

interface EditorSnapshot {
  clips: Clip[];
  selectedClipId: string | null;
  activePanel: PanelTab;
  aspectRatio: string;
  cropRegion: CropRegion;
  currentTime: number;
  textOverlays: TextOverlay[];
  selectedTextId: string | null;
  audioTracks: AudioTrack[];
  selectedAudioId: string | null;
}

const ASPECT_RATIOS = [
  { id: "custom", label: "Free", icon: Maximize2 },
  { id: "9:16", label: "9:16", w: 9, h: 16 },
  { id: "16:9", label: "16:9", w: 16, h: 9 },
  { id: "1:1", label: "1:1", w: 1, h: 1 },
  { id: "4:3", label: "4:3", w: 4, h: 3 },
];

const DEFAULT_CROP: CropRegion = { x: 0, y: 0, width: 1, height: 1 };

const genId = () => Math.random().toString(36).slice(2, 9);

const cloneClips = (clips: Clip[]) => clips.map((clip) => ({ ...clip, frames: [...clip.frames] }));

const sortClips = (clips: Clip[]) =>
  [...clips].sort((a, b) => a.timelineStart - b.timelineStart || a.timelineEnd - b.timelineEnd);

const getClipAtTimelineTime = (clips: Clip[], time: number) =>
  clips.find((clip) => time >= clip.timelineStart && time <= clip.timelineEnd);

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const normalizeCropRegion = (region?: CropRegion): CropRegion => {
  const width = clamp(region?.width ?? 1, MIN_CROP_SIZE, 1);
  const height = clamp(region?.height ?? 1, MIN_CROP_SIZE, 1);

  return {
    x: clamp(region?.x ?? 0, 0, 1 - width),
    y: clamp(region?.y ?? 0, 0, 1 - height),
    width,
    height,
  };
};

const getCropRegionForAspectRatio = (ratioId: string, sourceAspectRatio: number): CropRegion => {
  if (ratioId === "custom" || !Number.isFinite(sourceAspectRatio) || sourceAspectRatio <= 0) {
    return DEFAULT_CROP;
  }

  const ratio = ASPECT_RATIOS.find((item) => item.id === ratioId) as
    | { id: string; w: number; h: number }
    | undefined;

  if (!ratio) return DEFAULT_CROP;

  const targetAspectRatio = ratio.w / ratio.h;

  if (targetAspectRatio >= sourceAspectRatio) {
    const height = clamp(sourceAspectRatio / targetAspectRatio, MIN_CROP_SIZE, 1);
    return {
      x: 0,
      y: (1 - height) / 2,
      width: 1,
      height,
    };
  }

  const width = clamp(targetAspectRatio / sourceAspectRatio, MIN_CROP_SIZE, 1);
  return {
    x: (1 - width) / 2,
    y: 0,
    width,
    height: 1,
  };
};

/**
 * Recalculate timeline positions so clips are always adjacent (no gaps).
 * Preserves sort order, recomputes timelineStart/timelineEnd from durations.
 */
const recalculateTimeline = (clips: Clip[]): Clip[] => {
  const sorted = sortClips(clips);
  let position = 0;
  return sorted.map((clip) => {
    const duration = clip.endTime - clip.startTime;
    const result = { ...clip, timelineStart: position, timelineEnd: position + duration };
    position += duration;
    return result;
  });
};

export const VideoEditor = ({
  videoFile,
  onClose,
  onApply,
  initialTrimStart,
  initialTrimEnd,
  initialAspectRatio = "16:9",
  initialCropRegion,
  initialClips,
  initialTextOverlays,
  initialAudioTracks,
}: VideoEditorProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const cropContainerRef = useRef<HTMLDivElement>(null);
  const playingClipIdRef = useRef<string | null>(null);
  const dragStartSnapshotRef = useRef<EditorSnapshot | null>(null);
  const cropDragSnapshotRef = useRef<EditorSnapshot | null>(null);

  const [videoUrl, setVideoUrl] = useState("");
  const [videoDimensions, setVideoDimensions] = useState<VideoDimensions>({ width: 0, height: 0 });
  const [displayedVideoRect, setDisplayedVideoRect] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [sourceDuration, setSourceDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [clips, setClips] = useState<Clip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<PanelTab>(null);
  const [aspectRatio, setAspectRatio] = useState(initialAspectRatio);
  const [cropRegion, setCropRegion] = useState<CropRegion>(DEFAULT_CROP);
  const [frames, setFrames] = useState<string[]>([]);
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false);
  const [isDraggingHandle, setIsDraggingHandle] = useState<{
    clipId: string;
    edge: "start" | "end";
    startClientX: number;
    startTime: number;
    endTime: number;
    originalTimelineStart: number;
  } | null>(null);
  const [isDraggingCrop, setIsDraggingCrop] = useState<{
    type: CropHandle;
    startX: number;
    startY: number;
    startRegion: CropRegion;
  } | null>(null);
  const [undoStack, setUndoStack] = useState<EditorSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditorSnapshot[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [showDeleteClipDialog, setShowDeleteClipDialog] = useState(false);
  const [timelineViewportWidth, setTimelineViewportWidth] = useState(0);
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [isDraggingText, setIsDraggingText] = useState<{
    textId: string;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const [isResizingText, setIsResizingText] = useState<{
    textId: string;
    startClientX: number;
    startClientY: number;
    startScale: number;
  } | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>([]);
  const [selectedAudioId, setSelectedAudioId] = useState<string | null>(null);
  const [isExtractingAudio, setIsExtractingAudio] = useState(false);
  const [isDraggingAudio, setIsDraggingAudio] = useState<{
    trackId: string;
    startClientX: number;
    startClientY: number;
    startTimelineStart: number;
    startLane: number;
  } | null>(null);
  const [isDraggingAudioHandle, setIsDraggingAudioHandle] = useState<{
    trackId: string;
    edge: "start" | "end";
    startClientX: number;
    startTrimStart: number;
    startTrimEnd: number;
    startTimelineStart: number;
  } | null>(null);
  const [isSnappingToPlayhead, setIsSnappingToPlayhead] = useState(false);
  const audioFileInputRef = useRef<HTMLInputElement>(null);
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());

  const parseTime = (time: string | undefined): number => {
    if (!time) return 0;
    const parts = time.split(":").map(Number);
    return parts.length === 2 ? parts[0] * 60 + parts[1] : 0;
  };

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const captureFrame = (video: HTMLVideoElement, time: number): Promise<string> =>
    new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("timeout")), 3000);
      const handler = () => {
        const canvas = document.createElement("canvas");
        canvas.width = Math.min(video.videoWidth, 160);
        canvas.height = Math.min(video.videoHeight, 90);
        const context = canvas.getContext("2d");

        if (!context) {
          clearTimeout(timeout);
          reject(new Error("missing context"));
          return;
        }

        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        clearTimeout(timeout);
        resolve(canvas.toDataURL("image/jpeg", 0.6));
      };

      video.addEventListener("seeked", handler, { once: true });
      video.currentTime = time;
    });

  const sortedClips = useMemo(() => sortClips(clips), [clips]);
  const timelineDuration = useMemo(() => {
    const lastClipEnd = sortedClips[sortedClips.length - 1]?.timelineEnd ?? sourceDuration;
    // Extend timeline if any audio track extends beyond the last clip
    const maxAudioEnd = audioTracks.reduce((max, track) => {
      const trackEnd = track.timelineStart + (track.trimEnd - track.trimStart);
      return Math.max(max, trackEnd);
    }, 0);
    return Math.max(lastClipEnd, maxAudioEnd);
  }, [sortedClips, sourceDuration, audioTracks]);

  const selectedClip = useMemo(
    () => clips.find((clip) => clip.id === selectedClipId) ?? null,
    [clips, selectedClipId],
  );
  const currentClip = useMemo(
    () => getClipAtTimelineTime(sortedClips, currentTime) ?? null,
    [sortedClips, currentTime],
  );
  const sourceAspectRatio = useMemo(
    () =>
      videoDimensions.width > 0 && videoDimensions.height > 0
        ? videoDimensions.width / videoDimensions.height
        : 16 / 9,
    [videoDimensions],
  );
  const cropFrameRect = useMemo(
    () => ({
      x: displayedVideoRect.x + cropRegion.x * displayedVideoRect.width,
      y: displayedVideoRect.y + cropRegion.y * displayedVideoRect.height,
      width: cropRegion.width * displayedVideoRect.width,
      height: cropRegion.height * displayedVideoRect.height,
    }),
    [cropRegion, displayedVideoRect],
  );
  const lockedCropRatio = useMemo(() => {
    if (aspectRatio === "custom") return null;

    const ratio = ASPECT_RATIOS.find((item) => item.id === aspectRatio) as
      | { id: string; w: number; h: number }
      | undefined;

    if (!ratio || sourceAspectRatio <= 0) return null;

    return (ratio.w / ratio.h) / sourceAspectRatio;
  }, [aspectRatio, sourceAspectRatio]);
  const croppedPreviewAspectRatio = useMemo(() => {
    if (!cropRegion.height) return sourceAspectRatio;
    return sourceAspectRatio * (cropRegion.width / cropRegion.height);
  }, [cropRegion.height, cropRegion.width, sourceAspectRatio]);
  const croppedVideoStyle = useMemo(
    () => ({
      width: `${100 / cropRegion.width}%`,
      height: `${100 / cropRegion.height}%`,
      left: `${(-cropRegion.x / cropRegion.width) * 100}%`,
      top: `${(-cropRegion.y / cropRegion.height) * 100}%`,
      objectFit: "cover" as const,
    }),
    [cropRegion.height, cropRegion.width, cropRegion.x, cropRegion.y],
  );
  const timelineSidePadding = useMemo(
    () => clamp(timelineViewportWidth * 0.16, TIMELINE_LEAD_PADDING, 140),
    [timelineViewportWidth],
  );
  const timelineContentWidth = useMemo(
    () => timelineDuration * PIXELS_PER_SECOND + timelineSidePadding * 2,
    [timelineDuration, timelineSidePadding],
  );

  // Use a ref to always have the latest state for snapshots (avoids stale closures in undo/redo)
  const stateRef = useRef({ clips, selectedClipId, activePanel, aspectRatio, cropRegion, currentTime, textOverlays, selectedTextId, audioTracks, selectedAudioId });
  stateRef.current = { clips, selectedClipId, activePanel, aspectRatio, cropRegion, currentTime, textOverlays, selectedTextId, audioTracks, selectedAudioId };

  const createSnapshot = useCallback(
    (): EditorSnapshot => ({
      clips: cloneClips(stateRef.current.clips),
      selectedClipId: stateRef.current.selectedClipId,
      activePanel: stateRef.current.activePanel,
      aspectRatio: stateRef.current.aspectRatio,
      cropRegion: { ...stateRef.current.cropRegion },
      currentTime: stateRef.current.currentTime,
      textOverlays: stateRef.current.textOverlays.map(t => ({ ...t })),
      selectedTextId: stateRef.current.selectedTextId,
      audioTracks: stateRef.current.audioTracks.map(t => ({ ...t })),
      selectedAudioId: stateRef.current.selectedAudioId,
    }),
    [],
  );

  const updateDisplayedVideoRect = useCallback(() => {
    const stage = cropContainerRef.current;
    const video = videoRef.current;

    if (!stage || !video) {
      setDisplayedVideoRect({ x: 0, y: 0, width: 0, height: 0 });
      return;
    }

    const stageRect = stage.getBoundingClientRect();
    const videoRect = video.getBoundingClientRect();

    if (!videoRect.width || !videoRect.height) {
      setDisplayedVideoRect({ x: 0, y: 0, width: 0, height: 0 });
      return;
    }

    setDisplayedVideoRect({
      x: Math.max(videoRect.left - stageRect.left, 0),
      y: Math.max(videoRect.top - stageRect.top, 0),
      width: videoRect.width,
      height: videoRect.height,
    });
  }, []);

  const syncVideoToTimelineTime = useCallback((time: number, nextClips: Clip[]) => {
    const video = videoRef.current;
    if (!video) return;

    const orderedClips = sortClips(nextClips);
    const clipAtTime = getClipAtTimelineTime(orderedClips, time);

    if (clipAtTime) {
      playingClipIdRef.current = clipAtTime.id;
      video.currentTime = clipAtTime.startTime + (time - clipAtTime.timelineStart);
      video.volume = clamp(clipAtTime.volume / 100, 0, 1);
      return;
    }

    const nextClip = orderedClips.find((clip) => clip.timelineStart > time);
    const previousClip = [...orderedClips].reverse().find((clip) => clip.timelineEnd < time);

    if (nextClip) {
      playingClipIdRef.current = nextClip.id;
      video.currentTime = nextClip.startTime;
      video.volume = clamp(nextClip.volume / 100, 0, 1);
      return;
    }

    if (previousClip) {
      playingClipIdRef.current = previousClip.id;
      video.currentTime = previousClip.endTime;
      video.volume = clamp(previousClip.volume / 100, 0, 1);
    }
  }, []);

  const restoreSnapshot = useCallback(
    (snapshot: EditorSnapshot) => {
      videoRef.current?.pause();
      setIsPlaying(false);
      setClips(cloneClips(snapshot.clips));
      setSelectedClipId(snapshot.selectedClipId);
      setActivePanel(snapshot.activePanel);
      setAspectRatio(snapshot.aspectRatio);
      setCropRegion({ ...snapshot.cropRegion });
      setCurrentTime(snapshot.currentTime);
      setTextOverlays(snapshot.textOverlays.map(t => ({ ...t })));
      setSelectedTextId(snapshot.selectedTextId);
      setAudioTracks(snapshot.audioTracks.map(t => ({ ...t })));
      setSelectedAudioId(snapshot.selectedAudioId);
      requestAnimationFrame(() => syncVideoToTimelineTime(snapshot.currentTime, snapshot.clips));
    },
    [syncVideoToTimelineTime],
  );

  const commitEditorChange = useCallback(
    (updater: (draft: EditorSnapshot) => void) => {
      const previous = createSnapshot();
      const next: EditorSnapshot = {
        ...previous,
        clips: cloneClips(previous.clips),
        cropRegion: { ...previous.cropRegion },
        textOverlays: previous.textOverlays.map(t => ({ ...t })),
        audioTracks: previous.audioTracks.map(t => ({ ...t })),
      };

      updater(next);

      setUndoStack((history) => [...history, previous]);
      setRedoStack([]);
      setHasUnsavedChanges(true);
      restoreSnapshot(next);
    },
    [createSnapshot, restoreSnapshot],
  );

  const startCropDrag = useCallback(
    (type: CropHandle, clientX: number, clientY: number) => {
      if (!cropDragSnapshotRef.current) {
        cropDragSnapshotRef.current = createSnapshot();
      }

      setIsDraggingCrop({
        type,
        startX: clientX,
        startY: clientY,
        startRegion: { ...cropRegion },
      });
    },
    [createSnapshot, cropRegion],
  );

  const getTimelineTimeFromClientX = useCallback(
    (clientX: number) => {
      if (!scrollContainerRef.current) return 0;

      const rect = scrollContainerRef.current.getBoundingClientRect();
      const scrollLeft = scrollContainerRef.current.scrollLeft;
      const x = clientX - rect.left + scrollLeft - timelineSidePadding;

      return clamp(x / PIXELS_PER_SECOND, 0, timelineDuration);
    },
    [timelineDuration, timelineSidePadding],
  );

  useEffect(() => {
    const url = URL.createObjectURL(videoFile);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  useEffect(() => {
    if (!videoUrl) return;

    let cancelled = false;
    const video = document.createElement("video");
    video.preload = "auto";
    video.src = videoUrl;
    video.muted = true;

    video.onloadeddata = async () => {
      if (cancelled) return;

      const fullDuration = video.duration;
      const start = parseTime(initialTrimStart);
      const end = initialTrimEnd ? parseTime(initialTrimEnd) : fullDuration;
      const safeEnd = Math.max(start + MIN_CLIP_DURATION, end);
      const nextVideoDimensions = {
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
      };
      const initialCrop = initialCropRegion
        ? normalizeCropRegion(initialCropRegion)
        : getCropRegionForAspectRatio(
            initialAspectRatio,
            nextVideoDimensions.width > 0 && nextVideoDimensions.height > 0
              ? nextVideoDimensions.width / nextVideoDimensions.height
              : 16 / 9,
          );

      setSourceDuration(fullDuration);
      setVideoDimensions(nextVideoDimensions);

      const capturedFrames: string[] = [];
      const frameCount = 24;

      for (let index = 0; index < frameCount; index += 1) {
        const time = (index / (frameCount - 1)) * fullDuration;
        try {
          const frame = await captureFrame(video, time);
          if (!cancelled) capturedFrames.push(frame);
        } catch {
          break;
        }
      }

      if (cancelled) return;

      const duration = safeEnd - start;
      const initialClip: Clip = {
        id: genId(),
        startTime: start,
        endTime: safeEnd,
        timelineStart: 0,
        timelineEnd: duration,
        volume: 100,
        frames: [],
      };

      const nextClips = initialClips && initialClips.length > 0
        ? recalculateTimeline(cloneClips(initialClips))
        : [initialClip];

      setFrames(capturedFrames);
      setClips(nextClips);
      setSelectedClipId(null);
      setActivePanel(null);
      setAspectRatio(initialAspectRatio);
      setCropRegion(initialCrop);
      setCurrentTime(0);
      setUndoStack([]);
      setRedoStack([]);
      setHasUnsavedChanges(false);
      setShowDeleteClipDialog(false);
      setSelectedTextId(null);
      setSelectedAudioId(null);
      setEditingTextId(null);
      setTextOverlays(initialTextOverlays ? initialTextOverlays.map(t => ({ ...t })) : []);
      setAudioTracks(initialAudioTracks ? initialAudioTracks.map(t => ({ ...t })) : []);

      requestAnimationFrame(() => syncVideoToTimelineTime(0, nextClips));
    };

    return () => {
      cancelled = true;
    };
  }, [videoUrl, initialTrimStart, initialTrimEnd, initialAspectRatio, initialCropRegion, initialClips, initialTextOverlays, initialAudioTracks, syncVideoToTimelineTime]);

  useEffect(() => {
    const video = videoRef.current;
    const stage = cropContainerRef.current;
    if (!video || !stage) return;

    updateDisplayedVideoRect();

    const observer = new ResizeObserver(() => updateDisplayedVideoRect());
    observer.observe(stage);
    observer.observe(video);

    const rafId = requestAnimationFrame(updateDisplayedVideoRect);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [activePanel, updateDisplayedVideoRect, videoUrl]);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateDisplayedVideoRect);
    return () => cancelAnimationFrame(rafId);
  }, [activePanel, updateDisplayedVideoRect, videoDimensions.height, videoDimensions.width]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const updateTimelineViewportWidth = () => setTimelineViewportWidth(container.clientWidth);

    updateTimelineViewportWidth();

    const observer = new ResizeObserver(updateTimelineViewportWidth);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || timelineViewportWidth === 0) return;

    const maxScrollLeft = Math.max(timelineContentWidth - timelineViewportWidth, 0);
    const playheadOffset = timelineSidePadding + currentTime * PIXELS_PER_SECOND;
    const nextScrollLeft = clamp(playheadOffset - timelineSidePadding, 0, maxScrollLeft);

    container.scrollLeft = nextScrollLeft;
  }, [currentTime, timelineContentWidth, timelineSidePadding, timelineViewportWidth]);

  // Handle drag for clip trim handles — RIPPLE TRIM with playhead snapping
  const PLAYHEAD_SNAP_THRESHOLD = 0.3; // seconds – snap when within this distance of the playhead
  useEffect(() => {
    if (!isDraggingHandle) return;

    const handleMouseMove = (event: MouseEvent) => {
      const deltaSeconds = (event.clientX - isDraggingHandle.startClientX) / PIXELS_PER_SECOND;
      const playheadTime = stateRef.current.currentTime;
      let snapped = false;

      setClips((previousClips) => {
        const clip = previousClips.find((item) => item.id === isDraggingHandle.clipId);

        if (!clip) return previousClips;

        let updatedClip = { ...clip };

        if (isDraggingHandle.edge === "start") {
          let newStartTime = clamp(
            isDraggingHandle.startTime + deltaSeconds,
            0,
            isDraggingHandle.endTime - MIN_CLIP_DURATION,
          );
          const playheadSourceTime = clip.startTime + (playheadTime - clip.timelineStart);
          if (playheadSourceTime > 0 && playheadSourceTime < clip.endTime - MIN_CLIP_DURATION) {
            if (Math.abs(newStartTime - playheadSourceTime) < PLAYHEAD_SNAP_THRESHOLD) {
              newStartTime = playheadSourceTime;
              snapped = true;
            }
          }
          // CapCut-style: visually shift clip right during drag (don't recalculate)
          const trimDelta = newStartTime - isDraggingHandle.startTime;
          const newTimelineStart = isDraggingHandle.originalTimelineStart + trimDelta;
          const newDuration = isDraggingHandle.endTime - newStartTime;
          updatedClip = {
            ...clip,
            startTime: newStartTime,
            timelineStart: newTimelineStart,
            timelineEnd: newTimelineStart + newDuration,
          };

          // Don't recalculate other clips during left-handle drag
          const nextClips = previousClips.map((c) => (c.id === updatedClip.id ? updatedClip : c));
          setHasUnsavedChanges(true);
          return nextClips;
        } else {
          let newEndTime = clamp(
            isDraggingHandle.endTime + deltaSeconds,
            isDraggingHandle.startTime + MIN_CLIP_DURATION,
            sourceDuration,
          );
          const playheadSourceTime = clip.startTime + (playheadTime - clip.timelineStart);
          if (playheadSourceTime > clip.startTime + MIN_CLIP_DURATION && playheadSourceTime <= sourceDuration) {
            if (Math.abs(newEndTime - playheadSourceTime) < PLAYHEAD_SNAP_THRESHOLD) {
              newEndTime = playheadSourceTime;
              snapped = true;
            }
          }
          updatedClip = {
            ...clip,
            endTime: newEndTime,
          };

          const nextClips = recalculateTimeline(
            previousClips.map((c) => (c.id === updatedClip.id ? updatedClip : c)),
          );

          setHasUnsavedChanges(true);
          return nextClips;
        }
      });

      setIsSnappingToPlayhead(snapped);
    };

    const handleMouseUp = () => {
      // On release, always recalculate timeline to snap clips back to front (ripple)
      setClips((prev) => recalculateTimeline(prev));
      if (dragStartSnapshotRef.current) {
        setUndoStack((history) => [...history, dragStartSnapshotRef.current as EditorSnapshot]);
        setRedoStack([]);
        dragStartSnapshotRef.current = null;
      }
      setIsDraggingHandle(null);
      setIsSnappingToPlayhead(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDraggingHandle, sourceDuration]);

  // Playhead drag
  useEffect(() => {
    if (!isDraggingPlayhead) return;

    const handleMouseMove = (event: MouseEvent) => {
      const nextTime = getTimelineTimeFromClientX(event.clientX);

      setCurrentTime(nextTime);
      syncVideoToTimelineTime(nextTime, clips);
    };

    const handleMouseUp = () => setIsDraggingPlayhead(false);

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [clips, getTimelineTimeFromClientX, isDraggingPlayhead, syncVideoToTimelineTime]);

  // Crop region drag
  useEffect(() => {
    if (!isDraggingCrop) return;

    const handleMouseMove = (event: MouseEvent) => {
      if (!cropContainerRef.current) return;

      const rect = cropContainerRef.current.getBoundingClientRect();
      const videoLeft = rect.left + displayedVideoRect.x;
      const videoTop = rect.top + displayedVideoRect.y;
      const videoWidth = displayedVideoRect.width;
      const videoHeight = displayedVideoRect.height;

      if (!videoWidth || !videoHeight) return;

      const dx = (event.clientX - isDraggingCrop.startX) / videoWidth;
      const dy = (event.clientY - isDraggingCrop.startY) / videoHeight;
      const pointerX = clamp((event.clientX - videoLeft) / videoWidth, 0, 1);
      const pointerY = clamp((event.clientY - videoTop) / videoHeight, 0, 1);
      const r = isDraggingCrop.startRegion;

      let next: CropRegion;

      if (isDraggingCrop.type === "move") {
        const nx = clamp(r.x + dx, 0, 1 - r.width);
        const ny = clamp(r.y + dy, 0, 1 - r.height);
        next = { ...r, x: nx, y: ny };
      } else if (lockedCropRatio) {
        if (isDraggingCrop.type.length === 2) {
          const anchorX = isDraggingCrop.type.includes("w") ? r.x + r.width : r.x;
          const anchorY = isDraggingCrop.type.includes("n") ? r.y + r.height : r.y;

          let width = Math.max(MIN_CROP_SIZE, Math.abs(pointerX - anchorX));
          let height = Math.max(MIN_CROP_SIZE, Math.abs(pointerY - anchorY));

          if (width / height > lockedCropRatio) {
            height = width / lockedCropRatio;
          } else {
            width = height * lockedCropRatio;
          }

          const maxWidth = isDraggingCrop.type.includes("w") ? anchorX : 1 - anchorX;
          const maxHeight = isDraggingCrop.type.includes("n") ? anchorY : 1 - anchorY;

          if (width > maxWidth) {
            width = maxWidth;
            height = width / lockedCropRatio;
          }

          if (height > maxHeight) {
            height = maxHeight;
            width = height * lockedCropRatio;
          }

          next = {
            x: isDraggingCrop.type.includes("w") ? anchorX - width : anchorX,
            y: isDraggingCrop.type.includes("n") ? anchorY - height : anchorY,
            width,
            height,
          };
        } else if (isDraggingCrop.type === "e" || isDraggingCrop.type === "w") {
          const anchorX = isDraggingCrop.type === "w" ? r.x + r.width : r.x;
          const centerY = r.y + r.height / 2;

          let width = Math.max(MIN_CROP_SIZE, Math.abs(pointerX - anchorX));
          let height = width / lockedCropRatio;

          const maxWidth = isDraggingCrop.type === "w" ? anchorX : 1 - anchorX;
          const maxHeight = 2 * Math.min(centerY, 1 - centerY);

          if (width > maxWidth) {
            width = maxWidth;
            height = width / lockedCropRatio;
          }

          if (height > maxHeight) {
            height = maxHeight;
            width = height * lockedCropRatio;
          }

          next = {
            x: isDraggingCrop.type === "w" ? anchorX - width : anchorX,
            y: clamp(centerY - height / 2, 0, 1 - height),
            width,
            height,
          };
        } else {
          const anchorY = isDraggingCrop.type === "n" ? r.y + r.height : r.y;
          const centerX = r.x + r.width / 2;

          let height = Math.max(MIN_CROP_SIZE, Math.abs(pointerY - anchorY));
          let width = height * lockedCropRatio;

          const maxHeight = isDraggingCrop.type === "n" ? anchorY : 1 - anchorY;
          const maxWidth = 2 * Math.min(centerX, 1 - centerX);

          if (height > maxHeight) {
            height = maxHeight;
            width = height * lockedCropRatio;
          }

          if (width > maxWidth) {
            width = maxWidth;
            height = width / lockedCropRatio;
          }

          next = {
            x: clamp(centerX - width / 2, 0, 1 - width),
            y: isDraggingCrop.type === "n" ? anchorY - height : anchorY,
            width,
            height,
          };
        }
      } else {
        let left = r.x;
        let right = r.x + r.width;
        let top = r.y;
        let bottom = r.y + r.height;

        if (isDraggingCrop.type.includes("w")) {
          left = clamp(pointerX, 0, right - MIN_CROP_SIZE);
        }
        if (isDraggingCrop.type.includes("e")) {
          right = clamp(pointerX, left + MIN_CROP_SIZE, 1);
        }
        if (isDraggingCrop.type.includes("n")) {
          top = clamp(pointerY, 0, bottom - MIN_CROP_SIZE);
        }
        if (isDraggingCrop.type.includes("s")) {
          bottom = clamp(pointerY, top + MIN_CROP_SIZE, 1);
        }

        next = {
          x: left,
          y: top,
          width: right - left,
          height: bottom - top,
        };
      }

      setCropRegion({
        x: clamp(next.x, 0, 1 - next.width),
        y: clamp(next.y, 0, 1 - next.height),
        width: clamp(next.width, MIN_CROP_SIZE, 1),
        height: clamp(next.height, MIN_CROP_SIZE, 1),
      });
      setHasUnsavedChanges(true);
    };

    const handleMouseUp = () => {
      if (cropDragSnapshotRef.current) {
        setUndoStack((history) => [...history, cropDragSnapshotRef.current as EditorSnapshot]);
        setRedoStack([]);
        cropDragSnapshotRef.current = null;
      }
      setIsDraggingCrop(null);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [displayedVideoRect, isDraggingCrop, lockedCropRatio]);

  const seekTo = useCallback(
    (time: number) => {
      const safeTime = Math.max(0, Math.min(time, timelineDuration));
      setCurrentTime(safeTime);
      syncVideoToTimelineTime(safeTime, clips);
    },
    [clips, syncVideoToTimelineTime, timelineDuration],
  );

  // Check if we're in an audio-only region (beyond all clips)
  const lastClipEnd = useMemo(() => {
    const lastClip = sortedClips[sortedClips.length - 1];
    return lastClip?.timelineEnd ?? 0;
  }, [sortedClips]);

  const isInAudioOnlyRegion = currentTime >= lastClipEnd && lastClipEnd < timelineDuration;

  // Interval-based playback for audio-only regions (no video playing)
  const audioOnlyIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isPlaying && isInAudioOnlyRegion) {
      const lastTick = { current: performance.now() };
      audioOnlyIntervalRef.current = setInterval(() => {
        const now = performance.now();
        const delta = (now - lastTick.current) / 1000;
        lastTick.current = now;
        setCurrentTime((prev) => {
          const next = prev + delta;
          if (next >= timelineDuration) {
            // End of timeline
            setIsPlaying(false);
            return timelineDuration;
          }
          return next;
        });
      }, 1000 / 30); // 30fps tick
    } else if (audioOnlyIntervalRef.current) {
      clearInterval(audioOnlyIntervalRef.current);
      audioOnlyIntervalRef.current = null;
    }
    return () => {
      if (audioOnlyIntervalRef.current) {
        clearInterval(audioOnlyIntervalRef.current);
        audioOnlyIntervalRef.current = null;
      }
    };
  }, [isPlaying, isInAudioOnlyRegion, timelineDuration]);

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const activeClip =
      sortedClips.find((clip) => clip.id === playingClipIdRef.current) ??
      getClipAtTimelineTime(sortedClips, currentTime);

    if (!activeClip) return;

    const timelineTime = clamp(
      activeClip.timelineStart + (video.currentTime - activeClip.startTime),
      activeClip.timelineStart,
      activeClip.timelineEnd,
    );

    setCurrentTime(timelineTime);
    video.volume = clamp(activeClip.volume / 100, 0, 1);

    if (video.currentTime >= activeClip.endTime - 0.05) {
      const clipIndex = sortedClips.findIndex((clip) => clip.id === activeClip.id);
      const nextClip = sortedClips[clipIndex + 1];

      if (nextClip) {
        playingClipIdRef.current = nextClip.id;
        video.currentTime = nextClip.startTime;
        video.volume = clamp(nextClip.volume / 100, 0, 1);
        setCurrentTime(nextClip.timelineStart);
        return;
      }

      // No more clips — check if audio extends beyond
      const maxAudioEnd = audioTracks.reduce((max, track) => {
        const trackEnd = track.timelineStart + (track.trimEnd - track.trimStart);
        return Math.max(max, trackEnd);
      }, 0);

      video.pause();

      if (maxAudioEnd > activeClip.timelineEnd) {
        // Audio continues — enter audio-only playback (interval takes over)
        playingClipIdRef.current = null;
        setCurrentTime(activeClip.timelineEnd);
        // isPlaying stays true — the interval effect will handle time advancement
      } else {
        setIsPlaying(false);
        setCurrentTime(activeClip.timelineEnd);
      }
    }
  }, [currentTime, sortedClips, audioTracks]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    // If at end, restart
    if (currentTime >= timelineDuration) {
      setCurrentTime(0);
      const firstClip = sortedClips[0];
      if (firstClip) {
        playingClipIdRef.current = firstClip.id;
        video.currentTime = firstClip.startTime;
        video.volume = clamp(firstClip.volume / 100, 0, 1);
        void video.play();
      }
      setIsPlaying(true);
      return;
    }

    // Check if we're in audio-only region
    if (currentTime >= lastClipEnd && lastClipEnd < timelineDuration) {
      // Audio-only playback — just start, interval will advance time
      setIsPlaying(true);
      return;
    }

    if (sortedClips.length === 0) return;

    const clipAtTime = getClipAtTimelineTime(sortedClips, currentTime);
    const nextClip = clipAtTime ?? sortedClips.find((clip) => clip.timelineStart >= currentTime) ?? sortedClips[0];

    const nextTimelineTime = clipAtTime ? currentTime : nextClip.timelineStart;
    const nextVideoTime = nextClip.startTime + (nextTimelineTime - nextClip.timelineStart);

    playingClipIdRef.current = nextClip.id;
    setCurrentTime(nextTimelineTime);
    video.currentTime = nextVideoTime;
    video.volume = clamp(nextClip.volume / 100, 0, 1);
    void video.play();
    setIsPlaying(true);
  };

  const handleSplit = () => {
    if (!currentClip) return;

    const leftDuration = currentTime - currentClip.timelineStart;
    const rightDuration = currentClip.timelineEnd - currentTime;

    if (leftDuration < MIN_CLIP_DURATION || rightDuration < MIN_CLIP_DURATION) return;

    commitEditorChange((draft) => {
      const clipIndex = draft.clips.findIndex((clip) => clip.id === currentClip.id);
      if (clipIndex === -1) return;

      const splitSourceTime = currentClip.startTime + (currentTime - currentClip.timelineStart);
      const rightClipId = genId();
      const leftClip: Clip = {
        ...draft.clips[clipIndex],
        endTime: splitSourceTime,
        timelineEnd: currentTime,
      };
      const rightClip: Clip = {
        ...draft.clips[clipIndex],
        id: rightClipId,
        startTime: splitSourceTime,
        timelineStart: currentTime,
      };

      draft.clips.splice(clipIndex, 1, leftClip, rightClip);
      draft.clips = recalculateTimeline(draft.clips);
      draft.selectedClipId = rightClipId;
      draft.currentTime = currentTime;
    });
  };

  const handleDuplicate = () => {
    if (!selectedClip) return;

    commitEditorChange((draft) => {
      const orderedClips = sortClips(draft.clips);
      const selectedIndex = orderedClips.findIndex((clip) => clip.id === selectedClip.id);
      const selected = orderedClips[selectedIndex];
      if (!selected) return;

      const insertedClipId = genId();

      draft.clips.push({
        ...selected,
        id: insertedClipId,
        timelineStart: selected.timelineEnd,
        timelineEnd: selected.timelineEnd + (selected.endTime - selected.startTime),
      });

      draft.clips = recalculateTimeline(draft.clips);
      draft.selectedClipId = insertedClipId;
      const newClip = draft.clips.find((c) => c.id === insertedClipId);
      draft.currentTime = newClip?.timelineStart ?? selected.timelineEnd;
    });
  };

  const confirmDeleteClip = () => {
    if (!selectedClipId || clips.length <= 1) return;

    commitEditorChange((draft) => {
      const orderedClips = sortClips(draft.clips);
      const deletedIndex = orderedClips.findIndex((clip) => clip.id === selectedClipId);

      draft.clips = draft.clips.filter((clip) => clip.id !== selectedClipId);
      draft.clips = recalculateTimeline(draft.clips);

      const nextSelection =
        draft.clips.find((c) => orderedClips[deletedIndex + 1]?.id === c.id) ??
        draft.clips.find((c) => orderedClips[deletedIndex - 1]?.id === c.id) ??
        null;
      draft.selectedClipId = nextSelection?.id ?? null;
      draft.currentTime = nextSelection ? nextSelection.timelineStart : 0;
      draft.activePanel = null;
    });
    setShowDeleteClipDialog(false);
  };

  const handleDelete = () => {
    if (!selectedClipId || clips.length <= 1) return;
    setShowDeleteClipDialog(true);
  };

  const handleVolumeChange = (value: number) => {
    if (!selectedClip) return;

    commitEditorChange((draft) => {
      draft.clips = draft.clips.map((clip) =>
        clip.id === selectedClip.id ? { ...clip, volume: value } : clip,
      );
      draft.activePanel = "volume";
    });
  };

  const handleUndo = () => {
    const previous = undoStack[undoStack.length - 1];
    if (!previous) return;

    const currentSnapshot = createSnapshot();
    setUndoStack((history) => history.slice(0, -1));
    setRedoStack((history) => [...history, currentSnapshot]);
    restoreSnapshot(previous);
    setHasUnsavedChanges(true);
  };

  const handleRedo = () => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;

    const currentSnapshot = createSnapshot();
    setRedoStack((history) => history.slice(0, -1));
    setUndoStack((history) => [...history, currentSnapshot]);
    restoreSnapshot(next);
    setHasUnsavedChanges(true);
  };

  const handleApply = () => {
    // Flush any active inline text edit before saving
    if (editingTextId) {
      setEditingTextId(null);
    }

    const minStart = Math.min(...clips.map((clip) => clip.startTime));
    const maxEnd = Math.max(...clips.map((clip) => clip.endTime));

    setHasUnsavedChanges(false);
    onApply({
      trimStart: formatTime(minStart),
      trimEnd: formatTime(maxEnd),
      aspectRatio,
      cropRegion: { ...cropRegion },
      clips: sortClips(clips).map(c => ({ ...c, frames: [] })),
      textOverlays: textOverlays.map(t => ({ ...t })),
      audioTracks: audioTracks.map(t => ({ ...t })),
    });
  };

  const handleRequestClose = () => {
    if (hasUnsavedChanges) {
      setShowExitDialog(true);
      return;
    }
    onClose();
  };

  const handleTimelineClick = (event: React.MouseEvent<HTMLDivElement>) => {
    seekTo(getTimelineTimeFromClientX(event.clientX));
  };

  const handleSetCropForRatio = (ratioId: string) => {
    commitEditorChange((draft) => {
      draft.aspectRatio = ratioId;
      draft.activePanel = "crop";

      if (ratioId === "custom") {
        return;
      }

      draft.cropRegion = getCropRegionForAspectRatio(ratioId, sourceAspectRatio);
    });
  };

  // --- Text overlay handlers ---
  const handleAddText = () => {
    const newText: TextOverlay = {
      id: genId(),
      text: "Your text",
      fontFamily: "Inter",
      fontSize: 32,
      color: "#FFFFFF",
      bold: true,
      italic: false,
      x: 0.5,
      y: 0.5,
      scale: 1,
    };
    commitEditorChange((draft) => {
      draft.textOverlays = [...draft.textOverlays, newText];
      draft.selectedTextId = newText.id;
      draft.activePanel = "text";
    });
    // Also set local state immediately since commitEditorChange goes through restoreSnapshot
  };

  const handleUpdateText = (id: string, updates: Partial<TextOverlay>) => {
    const prev = createSnapshot();
    setTextOverlays(overlays => overlays.map(t => t.id === id ? { ...t, ...updates } : t));
    setUndoStack(history => [...history, prev]);
    setRedoStack([]);
    setHasUnsavedChanges(true);
  };

  const handleDeleteText = () => {
    if (!selectedTextId) return;
    commitEditorChange((draft) => {
      draft.textOverlays = draft.textOverlays.filter(t => t.id !== selectedTextId);
      draft.selectedTextId = null;
      draft.activePanel = null;
    });
  };

  const selectedText = textOverlays.find(t => t.id === selectedTextId) ?? null;

  // --- Audio extraction handler ---
  const handleAudioFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setIsExtractingAudio(true);
    try {
      // Use the video file directly as an audio source — browsers natively
      // decode audio from video containers, no FFmpeg WASM needed.
      const url = URL.createObjectURL(file);

      const audio = new Audio();
      audio.src = url;
      await new Promise<void>((resolve) => {
        audio.onloadedmetadata = () => resolve();
        audio.onerror = () => resolve();
      });

      const nextLane = audioTracks.length > 0 ? Math.max(...audioTracks.map((t) => t.lane)) + 1 : 0;

      const track: AudioTrack = {
        id: genId(),
        name: file.name.replace(/\.[^.]+$/, ""),
        blob: file,
        url,
        duration: audio.duration || 0,
        volume: 100,
        timelineStart: 0,
        trimStart: 0,
        trimEnd: audio.duration || 0,
        lane: nextLane,
      };

      setAudioTracks((prev) => [...prev, track]);
      setHasUnsavedChanges(true);
    } catch (err) {
      console.error("Audio extraction failed:", err);
    } finally {
      setIsExtractingAudio(false);
    }
  };

  const handleRemoveAudioTrack = (trackId: string) => {
    setAudioTracks((prev) => {
      const track = prev.find((t) => t.id === trackId);
      if (track) URL.revokeObjectURL(track.url);
      return prev.filter((t) => t.id !== trackId);
    });
    const el = audioRefs.current.get(trackId);
    if (el) {
      el.pause();
      audioRefs.current.delete(trackId);
    }
    setHasUnsavedChanges(true);
  };

  const handleAudioVolumeChange = (trackId: string, volume: number) => {
    setAudioTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, volume } : t))
    );
    const el = audioRefs.current.get(trackId);
    if (el) el.volume = clamp(volume / 100, 0, 1);
    setHasUnsavedChanges(true);
  };

  const handleSplitAudio = () => {
    if (!selectedAudioId) return;
    const track = audioTracks.find((t) => t.id === selectedAudioId);
    if (!track) return;
    const trackEnd = track.timelineStart + (track.trimEnd - track.trimStart);
    if (currentTime <= track.timelineStart || currentTime >= trackEnd) return;
    const splitSourceTime = track.trimStart + (currentTime - track.timelineStart);
    if (splitSourceTime - track.trimStart < MIN_CLIP_DURATION || track.trimEnd - splitSourceTime < MIN_CLIP_DURATION) return;

    const rightId = genId();
    const leftTrack: AudioTrack = { ...track, trimEnd: splitSourceTime };
    const rightTrack: AudioTrack = {
      ...track,
      id: rightId,
      trimStart: splitSourceTime,
      timelineStart: currentTime,
    };
    setAudioTracks((prev) => {
      const idx = prev.findIndex((t) => t.id === track.id);
      const next = [...prev];
      next.splice(idx, 1, leftTrack, rightTrack);
      return next;
    });
    setSelectedAudioId(rightId);
    setHasUnsavedChanges(true);
  };

  const handleDeleteAudio = () => {
    if (!selectedAudioId) return;
    handleRemoveAudioTrack(selectedAudioId);
    setSelectedAudioId(null);
  };

  const handleDuplicateAudio = () => {
    if (!selectedAudioId) return;
    const track = audioTracks.find((t) => t.id === selectedAudioId);
    if (!track) return;
    const trackDuration = track.trimEnd - track.trimStart;
    const newId = genId();
    setAudioTracks((prev) => [
      ...prev,
      { ...track, id: newId, timelineStart: track.timelineStart + trackDuration },
    ]);
    setSelectedAudioId(newId);
    setHasUnsavedChanges(true);
  };

  // Audio drag (reposition) effect — with collision prevention
  useEffect(() => {
    if (!isDraggingAudio) return;
    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = (e.clientX - isDraggingAudio.startClientX) / PIXELS_PER_SECOND;
      const deltaLanes = Math.round((e.clientY - isDraggingAudio.startClientY) / AUDIO_LANE_HEIGHT);
      const newLane = Math.max(0, isDraggingAudio.startLane + deltaLanes);
      let newStart = Math.max(0, isDraggingAudio.startTimelineStart + deltaX);

      setAudioTracks((prev) => {
        const draggedTrack = prev.find((t) => t.id === isDraggingAudio.trackId);
        if (!draggedTrack) return prev;
        const draggedDuration = draggedTrack.trimEnd - draggedTrack.trimStart;
        let newEnd = newStart + draggedDuration;

        // Only prevent overlapping with tracks on the SAME lane
        const sameLaneOthers = prev.filter((t) => t.id !== isDraggingAudio.trackId && t.lane === newLane);
        for (const other of sameLaneOthers) {
          const otherStart = other.timelineStart;
          const otherEnd = otherStart + (other.trimEnd - other.trimStart);
          if (newStart < otherEnd && newEnd > otherStart) {
            const snapLeft = otherStart - draggedDuration;
            const snapRight = otherEnd;
            if (Math.abs(newStart - snapLeft) < Math.abs(newStart - snapRight)) {
              newStart = Math.max(0, snapLeft);
            } else {
              newStart = snapRight;
            }
            newEnd = newStart + draggedDuration;
          }
        }

        return prev.map((t) => (t.id === isDraggingAudio.trackId ? { ...t, timelineStart: newStart, lane: newLane } : t));
      });
    };
    const handleMouseUp = () => {
      setIsDraggingAudio(null);
      setHasUnsavedChanges(true);
    };
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDraggingAudio]);

  // Audio trim handle drag effect
  useEffect(() => {
    if (!isDraggingAudioHandle) return;
    const handleMouseMove = (e: MouseEvent) => {
      const delta = (e.clientX - isDraggingAudioHandle.startClientX) / PIXELS_PER_SECOND;
      setAudioTracks((prev) =>
        prev.map((t) => {
          if (t.id !== isDraggingAudioHandle.trackId) return t;
          if (isDraggingAudioHandle.edge === "start") {
            const newTrimStart = clamp(
              isDraggingAudioHandle.startTrimStart + delta,
              0,
              isDraggingAudioHandle.startTrimEnd - MIN_CLIP_DURATION,
            );
            const trimDelta = newTrimStart - isDraggingAudioHandle.startTrimStart;
            return { ...t, trimStart: newTrimStart, timelineStart: isDraggingAudioHandle.startTimelineStart + trimDelta };
          } else {
            const newTrimEnd = clamp(
              isDraggingAudioHandle.startTrimEnd + delta,
              isDraggingAudioHandle.startTrimStart + MIN_CLIP_DURATION,
              t.duration,
            );
            return { ...t, trimEnd: newTrimEnd };
          }
        })
      );
    };
    const handleMouseUp = () => {
      setIsDraggingAudioHandle(null);
      setHasUnsavedChanges(true);
    };
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDraggingAudioHandle]);

  // Sync audio tracks with video playback
  useEffect(() => {
    audioTracks.forEach((track) => {
      let el = audioRefs.current.get(track.id);
      if (!el) {
        el = new Audio(track.url);
        audioRefs.current.set(track.id, el);
      }
      el.volume = clamp(track.volume / 100, 0, 1);

      const trackEnd = track.timelineStart + (track.trimEnd - track.trimStart);
      const inRange = currentTime >= track.timelineStart && currentTime < trackEnd;

      if (isPlaying && inRange) {
        const sourceTime = track.trimStart + (currentTime - track.timelineStart);
        el.currentTime = sourceTime;
        el.play().catch(() => {});
      } else {
        el.pause();
        if (inRange) {
          el.currentTime = track.trimStart + (currentTime - track.timelineStart);
        }
      }
    });
  }, [isPlaying, audioTracks]);

  // Sync audio position on seek
  useEffect(() => {
    if (isPlaying) return;
    audioTracks.forEach((track) => {
      const el = audioRefs.current.get(track.id);
      if (!el) return;
      const trackEnd = track.timelineStart + (track.trimEnd - track.trimStart);
      if (currentTime >= track.timelineStart && currentTime < trackEnd) {
        el.currentTime = track.trimStart + (currentTime - track.timelineStart);
      }
    });
  }, [currentTime, isPlaying, audioTracks]);

  // Cleanup audio elements on unmount
  useEffect(() => {
    return () => {
      audioRefs.current.forEach((el) => {
        el.pause();
        el.src = "";
      });
    };
  }, []);

  // Text drag effect
  useEffect(() => {
    if (!isDraggingText) return;

    const handleMouseMove = (event: MouseEvent) => {
      const container = cropContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const dx = (event.clientX - isDraggingText.startClientX) / rect.width;
      const dy = (event.clientY - isDraggingText.startClientY) / rect.height;
      const nx = clamp(isDraggingText.startX + dx, 0.05, 0.95);
      const ny = clamp(isDraggingText.startY + dy, 0.05, 0.95);
      setTextOverlays(overlays =>
        overlays.map(t => t.id === isDraggingText.textId ? { ...t, x: nx, y: ny } : t)
      );
      setHasUnsavedChanges(true);
    };

    const handleMouseUp = () => {
      if (dragStartSnapshotRef.current) {
        setUndoStack(history => [...history, dragStartSnapshotRef.current as EditorSnapshot]);
        setRedoStack([]);
        dragStartSnapshotRef.current = null;
      }
      setIsDraggingText(null);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDraggingText]);

  // Text resize effect
  useEffect(() => {
    if (!isResizingText) return;

    const handleMouseMove = (event: MouseEvent) => {
      const dx = event.clientX - isResizingText.startClientX;
      const dy = event.clientY - isResizingText.startClientY;
      const delta = (dx + dy) / 200;
      const newScale = clamp(isResizingText.startScale + delta, 0.3, 5);
      setTextOverlays(overlays =>
        overlays.map(t => t.id === isResizingText.textId ? { ...t, scale: newScale } : t)
      );
      setHasUnsavedChanges(true);
    };

    const handleMouseUp = () => {
      if (dragStartSnapshotRef.current) {
        setUndoStack(history => [...history, dragStartSnapshotRef.current as EditorSnapshot]);
        setRedoStack([]);
        dragStartSnapshotRef.current = null;
      }
      setIsResizingText(null);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizingText]);

  const getClipLeft = (clip: Clip) => timelineSidePadding + clip.timelineStart * PIXELS_PER_SECOND;
  const getClipWidth = (clip: Clip) => (clip.timelineEnd - clip.timelineStart) * PIXELS_PER_SECOND;
  const getPlayheadLeft = timelineSidePadding + currentTime * PIXELS_PER_SECOND;
  const canSplit =
    !!currentClip &&
    currentTime - currentClip.timelineStart > MIN_CLIP_DURATION &&
    currentClip.timelineEnd - currentTime > MIN_CLIP_DURATION;

  const timeMarkers = useMemo(() => {
    const markers: number[] = [];
    const interval = timelineDuration > 60 ? 10 : timelineDuration > 30 ? 5 : 2;
    for (let time = 0; time <= timelineDuration; time += interval) {
      markers.push(time);
    }
    return markers;
  }, [timelineDuration]);

  const mainToolbar = [
    {
      icon: Scissors,
      label: "Edit",
      action: () => {
        const clipAtTime = getClipAtTimelineTime(sortedClips, currentTime) ?? sortedClips[0];
        if (!clipAtTime) return;
        setSelectedClipId(clipAtTime.id);
        setSelectedTextId(null);
        setActivePanel(null);
      },
    },
    {
      icon: Type,
      label: "Text",
      action: () => {
        setSelectedClipId(null);
        if (textOverlays.length === 0) {
          handleAddText();
        } else {
          setSelectedTextId(textOverlays[0].id);
          setActivePanel("text");
        }
      },
    },
    {
      icon: RotateCcw,
      label: "Undo",
      action: handleUndo,
      disabled: undoStack.length === 0,
    },
    {
      icon: RotateCw,
      label: "Redo",
      action: handleRedo,
      disabled: redoStack.length === 0,
    },
  ];

  const clipToolbar = [
    { icon: SplitIcon, label: "Split", action: handleSplit, disabled: !canSplit },
    { icon: Trash2, label: "Delete", action: handleDelete, disabled: clips.length <= 1 },
    {
      icon: Crop,
      label: "Crop",
      action: () => setActivePanel(activePanel === "crop" ? null : "crop"),
    },
    { icon: Copy, label: "Duplicate", action: handleDuplicate },
    {
      icon: Volume2,
      label: "Volume",
      action: () => setActivePanel(activePanel === "volume" ? null : "volume"),
    },
    {
      icon: Captions,
      label: "Captions",
      action: () => setActivePanel(activePanel === "captions" ? null : "captions"),
    },
  ];

  const cropCornerHandleClass =
    "absolute z-10 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow-md";
  const cropEdgeHandleClass =
    "absolute z-10 rounded-full border border-background bg-foreground shadow-md";

  return (
    <>
      <div className="fixed inset-0 z-50 flex flex-col bg-background">
        <div className="flex items-center justify-between border-b border-border/40 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={handleRequestClose}>
            <X className="h-5 w-5" />
          </Button>

          <span className="text-sm font-medium text-foreground">Edit Video</span>

          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={handleUndo} disabled={undoStack.length === 0}>
              <RotateCcw className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleRedo} disabled={redoStack.length === 0}>
              <RotateCw className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleApply}>
              <Check className="h-5 w-5 text-primary" />
            </Button>
          </div>
        </div>

        <div className={cn("relative flex min-h-0 items-center justify-center overflow-hidden px-4 py-3", activePanel === "crop" ? "flex-[3]" : "flex-1")}>
          {videoUrl && (
            <div
              className="relative flex h-full w-full items-center justify-center"
              ref={cropContainerRef}
            >
              <div
                className={cn(
                  "relative flex items-center justify-center rounded-lg",
                  activePanel === "crop" ? "h-full w-full" : "h-full max-w-full overflow-hidden",
                )}
                style={activePanel === "crop" ? undefined : { aspectRatio: croppedPreviewAspectRatio }}
              >
                {/* Black screen overlay when in audio-only region */}
                {isInAudioOnlyRegion && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-black">
                    <Music className="h-12 w-12 text-muted-foreground/40" />
                  </div>
                )}
                <video
                  ref={videoRef}
                  src={videoUrl}
                  className={cn(
                    "rounded-lg",
                    activePanel === "crop" ? "block max-h-full max-w-full" : "absolute max-w-none",
                  )}
                  playsInline
                  style={activePanel === "crop" ? { objectFit: "contain" } : croppedVideoStyle}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={() => {
                    // Don't stop playing if audio extends beyond video
                    if (!isInAudioOnlyRegion) setIsPlaying(false);
                  }}
                  onPause={() => {
                    // Don't mark as not playing if we're in audio-only region
                    if (!isInAudioOnlyRegion) setIsPlaying(false);
                  }}
                  onPlay={() => setIsPlaying(true)}
                  onLoadedData={updateDisplayedVideoRect}
                  onLoadedMetadata={updateDisplayedVideoRect}
                />
              </div>

              {/* Crop overlay */}
              {activePanel === "crop" && displayedVideoRect.width > 1 && displayedVideoRect.height > 1 && (
                <div className="absolute inset-0 z-10">
                  <div className="pointer-events-none absolute inset-0">
                    <div
                      className="absolute bg-background/70"
                      style={{
                        left: `${displayedVideoRect.x}px`,
                        top: `${displayedVideoRect.y}px`,
                        width: `${displayedVideoRect.width}px`,
                        height: `${Math.max(cropFrameRect.y - displayedVideoRect.y, 0)}px`,
                      }}
                    />
                    <div
                      className="absolute bg-background/70"
                      style={{
                        left: `${displayedVideoRect.x}px`,
                        top: `${cropFrameRect.y + cropFrameRect.height}px`,
                        width: `${displayedVideoRect.width}px`,
                        height: `${Math.max(displayedVideoRect.y + displayedVideoRect.height - (cropFrameRect.y + cropFrameRect.height), 0)}px`,
                      }}
                    />
                    <div
                      className="absolute bg-background/70"
                      style={{
                        left: `${displayedVideoRect.x}px`,
                        top: `${cropFrameRect.y}px`,
                        width: `${Math.max(cropFrameRect.x - displayedVideoRect.x, 0)}px`,
                        height: `${cropFrameRect.height}px`,
                      }}
                    />
                    <div
                      className="absolute bg-background/70"
                      style={{
                        left: `${cropFrameRect.x + cropFrameRect.width}px`,
                        top: `${cropFrameRect.y}px`,
                        width: `${Math.max(displayedVideoRect.x + displayedVideoRect.width - (cropFrameRect.x + cropFrameRect.width), 0)}px`,
                        height: `${cropFrameRect.height}px`,
                      }}
                    />
                  </div>

                  <div
                    className="absolute cursor-move border-2 border-foreground"
                    style={{
                      left: `${cropFrameRect.x}px`,
                      top: `${cropFrameRect.y}px`,
                      width: `${cropFrameRect.width}px`,
                      height: `${cropFrameRect.height}px`,
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      startCropDrag("move", e.clientX, e.clientY);
                    }}
                  >
                    {/* Grid lines */}
                    <div className="pointer-events-none absolute inset-0">
                      <div className="absolute bottom-0 left-1/3 top-0 w-px bg-foreground/70" />
                      <div className="absolute bottom-0 left-2/3 top-0 w-px bg-foreground/70" />
                      <div className="absolute left-0 right-0 top-1/3 h-px bg-foreground/70" />
                      <div className="absolute left-0 right-0 top-2/3 h-px bg-foreground/70" />
                    </div>
                  </div>

                  {/* Corner handles */}
                  {(["nw", "ne", "sw", "se"] as const).map((corner) => {
                    const isLeft = corner.includes("w");
                    const isTop = corner.includes("n");
                    return (
                      <div
                        key={corner}
                        className={cropCornerHandleClass}
                        style={{
                          left: `${isLeft ? cropFrameRect.x : cropFrameRect.x + cropFrameRect.width}px`,
                          top: `${isTop ? cropFrameRect.y : cropFrameRect.y + cropFrameRect.height}px`,
                          cursor: corner === "nw" || corner === "se" ? "nwse-resize" : "nesw-resize",
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          startCropDrag(corner, e.clientX, e.clientY);
                        }}
                      />
                    );
                  })}

                  {/* Edge handles */}
                  {([
                    {
                      key: "n",
                      cursor: "ns-resize",
                      className: `${cropEdgeHandleClass} h-2.5 w-10 -translate-x-1/2 -translate-y-1/2`,
                      style: {
                        left: `${cropFrameRect.x + cropFrameRect.width / 2}px`,
                        top: `${cropFrameRect.y}px`,
                      },
                    },
                    {
                      key: "s",
                      cursor: "ns-resize",
                      className: `${cropEdgeHandleClass} h-2.5 w-10 -translate-x-1/2 -translate-y-1/2`,
                      style: {
                        left: `${cropFrameRect.x + cropFrameRect.width / 2}px`,
                        top: `${cropFrameRect.y + cropFrameRect.height}px`,
                      },
                    },
                    {
                      key: "w",
                      cursor: "ew-resize",
                      className: `${cropEdgeHandleClass} h-10 w-2.5 -translate-x-1/2 -translate-y-1/2`,
                      style: {
                        left: `${cropFrameRect.x}px`,
                        top: `${cropFrameRect.y + cropFrameRect.height / 2}px`,
                      },
                    },
                    {
                      key: "e",
                      cursor: "ew-resize",
                      className: `${cropEdgeHandleClass} h-10 w-2.5 -translate-x-1/2 -translate-y-1/2`,
                      style: {
                        left: `${cropFrameRect.x + cropFrameRect.width}px`,
                        top: `${cropFrameRect.y + cropFrameRect.height / 2}px`,
                      },
                    },
                  ] as const).map((handle) => (
                    <div
                      key={handle.key}
                      className={handle.className}
                      style={{ ...handle.style, cursor: handle.cursor }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startCropDrag(handle.key, e.clientX, e.clientY);
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Text overlays on preview */}
              {activePanel !== "crop" && textOverlays.map((overlay) => (
                <div
                  key={overlay.id}
                  className={cn(
                    "absolute z-20 cursor-move select-none",
                    selectedTextId === overlay.id && "ring-2 ring-primary ring-offset-1 ring-offset-transparent rounded",
                  )}
                  style={{
                    left: `${overlay.x * 100}%`,
                    top: `${overlay.y * 100}%`,
                    transform: `translate(-50%, -50%) scale(${overlay.scale})`,
                    fontFamily: `'${overlay.fontFamily}', sans-serif`,
                    fontSize: `${overlay.fontSize}px`,
                    color: overlay.color,
                    fontWeight: overlay.bold ? 700 : 400,
                    fontStyle: overlay.italic ? "italic" : "normal",
                    textShadow: "0 2px 8px rgba(0,0,0,0.6)",
                    whiteSpace: "nowrap",
                    lineHeight: 1.2,
                  }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dragStartSnapshotRef.current = createSnapshot();
                    setSelectedTextId(overlay.id);
                    setSelectedClipId(null);
                    setActivePanel("text");
                    setIsDraggingText({
                      textId: overlay.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      startX: overlay.x,
                      startY: overlay.y,
                    });
                  }}
                  onDoubleClick={() => setEditingTextId(overlay.id)}
                >
                  {editingTextId === overlay.id ? (
                    <input
                      autoFocus
                      className="bg-transparent border-none outline-none text-inherit font-inherit min-w-[60px]"
                      style={{ fontSize: "inherit", fontFamily: "inherit", color: "inherit", fontWeight: "inherit", fontStyle: "inherit" }}
                      value={overlay.text}
                      onChange={(e) => {
                        setTextOverlays(overlays => overlays.map(t => t.id === overlay.id ? { ...t, text: e.target.value } : t));
                        setHasUnsavedChanges(true);
                      }}
                      onBlur={() => setEditingTextId(null)}
                      onKeyDown={(e) => { if (e.key === "Enter") setEditingTextId(null); }}
                    />
                  ) : (
                    overlay.text
                  )}

                  {/* Resize handle */}
                  {selectedTextId === overlay.id && (
                    <div
                      className="absolute -bottom-2 -right-2 h-4 w-4 cursor-se-resize rounded-full bg-primary shadow-md"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        dragStartSnapshotRef.current = createSnapshot();
                        setIsResizingText({
                          textId: overlay.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          startScale: overlay.scale,
                        });
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {activePanel !== "crop" && (
          <>
            <div className="flex items-center justify-center gap-6 py-2">
              <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={() => seekTo(currentTime - 5)}>
                <SkipBack className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-full" onClick={togglePlay}>
                {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="ml-0.5 h-6 w-6" />}
              </Button>
              <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={() => seekTo(currentTime + 5)}>
                <SkipForward className="h-5 w-5" />
              </Button>
            </div>

            <div className="mb-2 text-center font-mono text-xs text-primary">
              {formatTime(currentTime)} / {formatTime(timelineDuration)}
            </div>
          </>
        )}

        <div className={cn("px-2 pb-2", activePanel === "crop" && "hidden")}>
          <div
            ref={scrollContainerRef}
            className="relative select-none touch-none overflow-x-auto rounded-xl border border-border/40 bg-card/20 px-2 py-2"
            style={{ cursor: isDraggingPlayhead ? "grabbing" : "default" }}
          >
            <div className="relative h-5" style={{ width: `${timelineContentWidth}px` }}>
              {timeMarkers.map((time) => (
                <div
                  key={time}
                  className="absolute top-0 text-[10px] text-muted-foreground"
                  style={{ left: `${timelineSidePadding + time * PIXELS_PER_SECOND}px`, transform: "translateX(-50%)" }}
                >
                  {formatTime(time)}
                </div>
              ))}
            </div>

            <div
              className="relative mb-1 h-16"
              style={{ width: `${timelineContentWidth}px` }}
              onClick={handleTimelineClick}
            >



              {sortedClips.map((clip) => (
                <div
                  key={clip.id}
                  className={cn(
                    "absolute top-0 h-full cursor-pointer overflow-hidden rounded-md transition-all",
                    selectedClipId === clip.id
                      ? "border border-transparent ring-2 ring-inset ring-foreground"
                      : "border border-border/40 hover:border-foreground/60",
                  )}
                  style={{
                    left: `${getClipLeft(clip)}px`,
                    width: `${getClipWidth(clip)}px`,
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedClipId(clip.id);
                    setSelectedAudioId(null);
                    setActivePanel(null);
                  }}
                >
                  <div className="absolute inset-0 flex opacity-95">
                    {frames
                      .filter((_, index) => {
                        const frameTime = (index / Math.max(frames.length - 1, 1)) * sourceDuration;
                        return frameTime >= clip.startTime && frameTime <= clip.endTime;
                      })
                      .map((frame, index) => (
                        <img
                          key={`${clip.id}-${index}`}
                          src={frame}
                          alt="Clip frame"
                          className="h-full flex-1 object-cover"
                        />
                      ))}
                  </div>

                  <div className="absolute left-1 top-0.5 rounded bg-foreground/80 px-1 text-[9px] text-background">
                    {formatTime(clip.timelineEnd - clip.timelineStart)}
                  </div>

                  <div className="absolute right-1 top-0.5 rounded bg-foreground/80 px-1 text-[9px] text-background">
                    {clip.volume}%
                  </div>

                  {/* Left trim handle - CapCut style */}
                  <div
                    className={cn(
                      "absolute left-0 top-0 z-10 flex h-full w-4 cursor-ew-resize items-center justify-center rounded-l-md transition-colors",
                      selectedClipId === clip.id
                        ? "bg-foreground hover:bg-foreground"
                        : "bg-foreground/70 hover:bg-foreground/90",
                      isDraggingHandle?.clipId === clip.id && isDraggingHandle?.edge === "start" && "w-5 bg-foreground",
                    )}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      dragStartSnapshotRef.current = createSnapshot();
                      setSelectedClipId(clip.id);
                      setActivePanel(null);
                      setIsDraggingHandle({
                        clipId: clip.id,
                        edge: "start",
                        startClientX: event.clientX,
                        startTime: clip.startTime,
                        endTime: clip.endTime,
                        originalTimelineStart: clip.timelineStart,
                      });
                    }}
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <div className="h-1.5 w-0.5 rounded-full bg-background/90" />
                      <div className="h-1.5 w-0.5 rounded-full bg-background/90" />
                      <div className="h-1.5 w-0.5 rounded-full bg-background/90" />
                    </div>
                  </div>

                  {/* Right trim handle - CapCut style */}
                  <div
                    className={cn(
                      "absolute right-0 top-0 z-10 flex h-full w-4 cursor-ew-resize items-center justify-center rounded-r-md transition-colors",
                      selectedClipId === clip.id
                        ? "bg-foreground hover:bg-foreground"
                        : "bg-foreground/70 hover:bg-foreground/90",
                      isDraggingHandle?.clipId === clip.id && isDraggingHandle?.edge === "end" && "w-5 bg-foreground",
                    )}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      dragStartSnapshotRef.current = createSnapshot();
                      setSelectedClipId(clip.id);
                      setActivePanel(null);
                      setIsDraggingHandle({
                        clipId: clip.id,
                        edge: "end",
                        startClientX: event.clientX,
                        startTime: clip.startTime,
                        endTime: clip.endTime,
                        originalTimelineStart: clip.timelineStart,
                      });
                    }}
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <div className="h-1.5 w-0.5 rounded-full bg-background/90" />
                      <div className="h-1.5 w-0.5 rounded-full bg-background/90" />
                      <div className="h-1.5 w-0.5 rounded-full bg-background/90" />
                    </div>
                  </div>
                </div>
              ))}

              {sortedClips.map((clip, index) => {
                if (index === 0) return null;
                const previousClip = sortedClips[index - 1];
                if (Math.abs(previousClip.timelineEnd - clip.timelineStart) > 0.01) return null;

                return (
                  <div
                    key={`divider-${clip.id}`}
                    className="absolute top-0 z-20 h-full w-[2px] bg-foreground/80"
                    style={{ left: `${getClipLeft(clip)}px` }}
                  />
                );
              })}

              <div
                className={cn(
                  "absolute top-0 z-30 h-full w-0.5 cursor-grab transition-colors",
                  isSnappingToPlayhead ? "bg-blue-500 w-1" : "bg-foreground",
                )}
                style={{ left: `${getPlayheadLeft}px` }}
                onMouseDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setIsDraggingPlayhead(true);
                }}
              >
                <div className={cn(
                  "absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-lg transition-colors",
                  isSnappingToPlayhead ? "bg-blue-500 w-4 h-4" : "bg-foreground",
                )} />
                {isSnappingToPlayhead && (
                  <div className="absolute left-1/2 top-0 h-full w-3 -translate-x-1/2 bg-blue-500/20 pointer-events-none" />
                )}
                {canSplit && (
                  <button
                    type="button"
                    className="absolute -bottom-8 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-card text-foreground shadow-lg transition-colors hover:bg-primary hover:text-primary-foreground"
                    onClick={(event) => {
                      event.stopPropagation();
                      handleSplit();
                    }}
                    title="Split clip"
                  >
                    <SplitIcon className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="relative" style={{ width: `${timelineContentWidth}px`, minHeight: `${(audioTracks.length > 0 ? (Math.max(...audioTracks.map((t) => t.lane)) + 1) * AUDIO_LANE_HEIGHT : 0)}px` }}>
              {/* Audio tracks */}
              {audioTracks.map((track) => {
                const trackDisplayDuration = track.trimEnd - track.trimStart;
                const trackLeft = timelineSidePadding + track.timelineStart * PIXELS_PER_SECOND;
                const trackWidth = trackDisplayDuration * PIXELS_PER_SECOND;
                const isSelected = selectedAudioId === track.id;
                const trackTop = track.lane * AUDIO_LANE_HEIGHT;
                const waveformBars = (() => {
                  const count = Math.max(Math.floor(trackDisplayDuration * 4), 20);
                  return Array.from({ length: count }, (_, i) => 20 + Math.sin(i * 0.7) * 30 + Math.abs(Math.sin(i * 1.3)) * 20);
                })();

                return (
                  <div
                    key={track.id}
                    className={cn(
                      "group absolute flex h-10 items-center overflow-hidden rounded cursor-grab active:cursor-grabbing",
                      isSelected
                        ? "border-2 border-emerald-400 bg-emerald-500/20 ring-1 ring-emerald-400/50"
                        : "border border-emerald-500/40 bg-emerald-500/10"
                    )}
                    style={{ width: `${trackWidth}px`, left: `${trackLeft}px`, top: `${trackTop}px` }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedAudioId(track.id);
                      setSelectedClipId(null);
                      setSelectedTextId(null);
                      setActivePanel(null);
                    }}
                    onMouseDown={(e) => {
                      if ((e.target as HTMLElement).closest("[data-audio-handle]")) return;
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedAudioId(track.id);
                      setSelectedClipId(null);
                      setSelectedTextId(null);
                      setActivePanel(null);
                      setIsDraggingAudio({
                        trackId: track.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        startTimelineStart: track.timelineStart,
                        startLane: track.lane,
                      });
                    }}
                  >
                    {/* Waveform visual */}
                    <div className="absolute inset-0 flex items-center gap-px px-1 opacity-40">
                      {waveformBars.map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-full bg-emerald-400"
                          style={{ height: `${h}%`, minWidth: "1px" }}
                        />
                      ))}
                    </div>
                    <div className="relative z-10 flex items-center gap-1.5 px-5">
                      <Music className="h-3 w-3 text-emerald-400 flex-shrink-0" />
                      <span className="truncate text-[10px] font-medium text-emerald-300">{track.name}</span>
                    </div>

                    {/* Left trim handle */}
                    <div
                      data-audio-handle
                      className={cn(
                        "absolute left-0 top-0 z-10 flex h-full w-3 cursor-ew-resize items-center justify-center transition-colors",
                        isSelected ? "bg-emerald-400/90 hover:bg-emerald-400" : "bg-emerald-500/60 hover:bg-emerald-500/80",
                      )}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedAudioId(track.id);
                        setIsDraggingAudioHandle({
                          trackId: track.id,
                          edge: "start",
                          startClientX: e.clientX,
                          startTrimStart: track.trimStart,
                          startTrimEnd: track.trimEnd,
                          startTimelineStart: track.timelineStart,
                        });
                      }}
                    >
                      <div className="h-6 w-0.5 rounded-full bg-background/90" />
                    </div>

                    {/* Right trim handle */}
                    <div
                      data-audio-handle
                      className={cn(
                        "absolute right-0 top-0 z-10 flex h-full w-3 cursor-ew-resize items-center justify-center transition-colors",
                        isSelected ? "bg-emerald-400/90 hover:bg-emerald-400" : "bg-emerald-500/60 hover:bg-emerald-500/80",
                      )}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedAudioId(track.id);
                        setIsDraggingAudioHandle({
                          trackId: track.id,
                          edge: "end",
                          startClientX: e.clientX,
                          startTrimStart: track.trimStart,
                          startTrimEnd: track.trimEnd,
                          startTimelineStart: track.timelineStart,
                        });
                      }}
                    >
                      <div className="h-6 w-0.5 rounded-full bg-background/90" />
                    </div>
                  </div>
                );
              })}


              {/* Add audio button */}
              <button
                type="button"
                onClick={() => audioFileInputRef.current?.click()}
                disabled={isExtractingAudio}
                className="mb-1 flex h-8 w-full items-center rounded border border-border/30 px-3 text-xs text-muted-foreground/60 hover:border-emerald-500/50 hover:text-emerald-400 transition-colors disabled:opacity-50"
              >
                {isExtractingAudio ? (
                  <>
                    <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
                    <span>Extracting audio...</span>
                  </>
                ) : (
                  <>
                    <Music className="h-3 w-3 mr-1.5" />
                    <span>+ Extract audio from video</span>
                  </>
                )}
              </button>
              <input
                ref={audioFileInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={handleAudioFileSelect}
              />

              <button
                type="button"
                onClick={handleAddText}
                className="flex h-8 w-full items-center rounded border border-border/30 px-3 text-xs text-muted-foreground/60 hover:border-primary/50 hover:text-primary transition-colors"
              >
                <span>+ Add text</span>
              </button>
            </div>
          </div>
        </div>

        {activePanel === "crop" && (
          <div className="border-t border-border/40 bg-card px-4 py-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">Drag the frame like CapCut, or choose a crop ratio:</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  commitEditorChange((draft) => {
                    draft.activePanel = "crop";
                    draft.cropRegion = getCropRegionForAspectRatio(draft.aspectRatio, sourceAspectRatio);
                  });
                }}
              >
                Reset
              </Button>
            </div>
            <div className="flex justify-center gap-3">
              {ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => handleSetCropForRatio(ratio.id)}
                  className={cn(
                    "flex min-w-[56px] flex-col items-center gap-1.5 rounded-lg border p-2 transition-colors",
                    aspectRatio === ratio.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/30 text-muted-foreground hover:border-border",
                  )}
                >
                  {ratio.id === "custom" ? (
                    <Maximize2 className="h-5 w-5" />
                  ) : (
                    <div
                      className="rounded-sm border-2 border-current"
                      style={{
                        width: `${Math.min(24, (ratio as { w: number; h: number }).w * 4)}px`,
                        height: `${Math.min(24, (ratio as { w: number; h: number }).h * 4)}px`,
                      }}
                    />
                  )}
                  <span className="text-[10px] font-medium">{ratio.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activePanel === "volume" && selectedClip && (
          <div className="border-t border-border/40 bg-card px-4 py-3">
            <div className="mx-auto max-w-sm space-y-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Clip volume</span>
                <span>{selectedClip.volume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={selectedClip.volume}
                onChange={(event) => handleVolumeChange(Number(event.target.value))}
                className="w-full accent-primary"
              />
            </div>
          </div>
        )}

        {activePanel === "volume" && selectedAudioId && !selectedClipId && (() => {
          const selectedAudio = audioTracks.find((t) => t.id === selectedAudioId);
          if (!selectedAudio) return null;
          return (
            <div className="border-t border-border/40 bg-card px-4 py-3">
              <div className="mx-auto max-w-sm space-y-3">
                <div className="flex items-center justify-between text-xs text-emerald-400">
                  <span>Audio volume</span>
                  <span>{selectedAudio.volume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={selectedAudio.volume}
                  onChange={(event) => handleAudioVolumeChange(selectedAudioId, Number(event.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>
          );
        })()}

        {activePanel === "captions" && (
          <div className="border-t border-border/40 bg-card px-4 py-3 text-center text-xs text-muted-foreground">
            Captions are available after processing the edited clip.
          </div>
        )}

        {activePanel === "text" && selectedText && (
          <div className="absolute bottom-[52px] left-0 right-0 z-40 border-t border-border/40 bg-card px-4 py-3 max-h-[40vh] overflow-y-auto shadow-lg">
            <div className="space-y-3">
              {/* Text input */}
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 block">Text</label>
                <input
                  type="text"
                  value={selectedText.text}
                  onChange={(e) => handleUpdateText(selectedText.id, { text: e.target.value })}
                  className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                />
              </div>

              {/* Font selection */}
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 block">Font</label>
                <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                  {GOOGLE_FONTS.map((font) => (
                    <button
                      key={font}
                      type="button"
                      onClick={() => {
                        loadGoogleFont(font);
                        handleUpdateText(selectedText.id, { fontFamily: font });
                      }}
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-xs transition-colors",
                        selectedText.fontFamily === font
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border/30 text-muted-foreground hover:border-border",
                      )}
                      style={{ fontFamily: `'${font}', sans-serif` }}
                    >
                      {font}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size & style */}
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 block">Size</label>
                  <input
                    type="range"
                    min="12"
                    max="120"
                    value={selectedText.fontSize}
                    onChange={(e) => handleUpdateText(selectedText.id, { fontSize: Number(e.target.value) })}
                    className="w-full accent-primary"
                  />
                </div>
                <span className="text-xs text-muted-foreground w-8 text-right">{selectedText.fontSize}</span>
                <button
                  type="button"
                  onClick={() => handleUpdateText(selectedText.id, { bold: !selectedText.bold })}
                  className={cn(
                    "h-8 w-8 rounded-md border flex items-center justify-center text-sm font-bold transition-colors",
                    selectedText.bold ? "border-primary bg-primary/10 text-primary" : "border-border/30 text-muted-foreground",
                  )}
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateText(selectedText.id, { italic: !selectedText.italic })}
                  className={cn(
                    "h-8 w-8 rounded-md border flex items-center justify-center text-sm italic transition-colors",
                    selectedText.italic ? "border-primary bg-primary/10 text-primary" : "border-border/30 text-muted-foreground",
                  )}
                >
                  I
                </button>
              </div>

              {/* Color picker */}
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 block">Color</label>
                <div className="flex gap-1.5 flex-wrap">
                  {TEXT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => handleUpdateText(selectedText.id, { color })}
                      className={cn(
                        "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                        selectedText.color === color ? "border-primary scale-110" : "border-border/50",
                      )}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <label className="h-7 w-7 rounded-full border-2 border-dashed border-border/50 flex items-center justify-center cursor-pointer hover:border-border text-[10px] text-muted-foreground">
                    +
                    <input
                      type="color"
                      className="sr-only"
                      value={selectedText.color}
                      onChange={(e) => handleUpdateText(selectedText.id, { color: e.target.value })}
                    />
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={handleAddText} className="flex-1">
                  <Type className="h-3.5 w-3.5 mr-1" /> Add Another
                </Button>
                <Button size="sm" variant="destructive" onClick={handleDeleteText}>
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="border-t border-border/40 bg-card">
          {selectedAudioId && !selectedClipId && !selectedTextId ? (
            <div className="flex items-center">
              <button
                type="button"
                className="p-3 text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => {
                  setSelectedAudioId(null);
                }}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex flex-1 justify-around py-2">
                {[
                  {
                    icon: SplitIcon,
                    label: "Split",
                    action: handleSplitAudio,
                    disabled: (() => {
                      const t = audioTracks.find((a) => a.id === selectedAudioId);
                      if (!t) return true;
                      return currentTime <= t.timelineStart || currentTime >= t.timelineStart + (t.trimEnd - t.trimStart);
                    })(),
                  },
                  { icon: Copy, label: "Duplicate", action: handleDuplicateAudio, disabled: false },
                  {
                    icon: Volume2,
                    label: "Volume",
                    action: () => setActivePanel(activePanel === "volume" ? null : "volume"),
                    disabled: false,
                  },
                  { icon: Trash2, label: "Delete", action: handleDeleteAudio, disabled: false },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.action}
                    disabled={item.disabled}
                    className={cn(
                      "flex flex-col items-center gap-1 px-3 py-1 text-emerald-400 transition-colors hover:text-emerald-300",
                      item.disabled && "pointer-events-none opacity-30",
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="text-[10px]">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : selectedTextId && !selectedClipId ? (
            <div className="flex items-center">
              <button
                type="button"
                className="p-3 text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => {
                  setSelectedTextId(null);
                  setActivePanel(null);
                }}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex flex-1 justify-around py-2">
                {[
                  { icon: Type, label: "Edit", action: () => setActivePanel("text") },
                  { icon: Move, label: "Move", action: () => {} },
                  { icon: Trash2, label: "Delete", action: handleDeleteText, disabled: false },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.action}
                    disabled={item.disabled}
                    className={cn(
                      "flex flex-col items-center gap-1 px-3 py-1 text-muted-foreground transition-colors hover:text-foreground",
                      item.disabled && "pointer-events-none opacity-30",
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="text-[10px]">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : selectedClipId ? (
            <div className="flex items-center">
              <button
                type="button"
                className="p-3 text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => {
                  setSelectedClipId(null);
                  setActivePanel(null);
                }}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex flex-1 justify-around py-2">
                {clipToolbar.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.action}
                    disabled={item.disabled}
                    className={cn(
                      "flex flex-col items-center gap-1 px-3 py-1 text-muted-foreground transition-colors hover:text-foreground",
                      item.disabled && "pointer-events-none opacity-30",
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="text-[10px]">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex justify-around py-2">
              {mainToolbar.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  disabled={item.disabled}
                  className={cn(
                    "flex flex-col items-center gap-1 px-3 py-1 text-muted-foreground transition-colors hover:text-foreground",
                    item.disabled && "pointer-events-none opacity-30",
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="text-[10px]">{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Exit without saving?</AlertDialogTitle>
            <AlertDialogDescription>
              Your edits will be lost if you leave now.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowExitDialog(false);
                onClose();
              }}
            >
              Yes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showDeleteClipDialog} onOpenChange={setShowDeleteClipDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this clip?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the selected clip from the timeline and can’t be undone unless you use undo right away.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteClip}>Delete clip</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
