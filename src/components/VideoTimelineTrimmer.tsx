import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Scissors, Play, Pause } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoTimelineTrimmerProps {
  videoFile: File;
  onTrimChange: (start: string, end: string) => void;
  initialStart?: string;
  initialEnd?: string;
}

export const VideoTimelineTrimmer = ({ 
  videoFile, 
  onTrimChange,
  initialStart = "0:00",
  initialEnd 
}: VideoTimelineTrimmerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [duration, setDuration] = useState<number>(0);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [frames, setFrames] = useState<string[]>([]);
  const [trimStartPx, setTrimStartPx] = useState(0);
  const [trimEndPx, setTrimEndPx] = useState(0);
  const [isDraggingStart, setIsDraggingStart] = useState(false);
  const [isDraggingEnd, setIsDraggingEnd] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  
  // Parse MM:SS to seconds
  const parseTime = (time: string): number => {
    if (!time) return 0;
    const parts = time.split(':').map(Number);
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  };
  
  // Format seconds to MM:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Load video and extract frames
  useEffect(() => {
    const url = URL.createObjectURL(videoFile);
    setVideoUrl(url);
    
    const video = document.createElement('video');
    video.preload = 'auto';
    video.src = url;
    video.muted = true;
    
    video.onloadeddata = async () => {
      const dur = video.duration;
      setDuration(dur);
      
      // Wait for timeline ref to be available with multiple attempts
      let timelineWidth = 0;
      for (let i = 0; i < 10; i++) {
        await new Promise(resolve => setTimeout(resolve, 50));
        timelineWidth = timelineRef.current?.offsetWidth || 0;
        if (timelineWidth > 0) break;
      }
      
      // Fallback if still not available
      if (timelineWidth === 0) {
        timelineWidth = 500;
      }
      
      console.log('Timeline width:', timelineWidth, 'Video duration:', dur);
      
      // Set initial trim end if not provided or empty
      if (!initialEnd || initialEnd === "") {
        const endPx = timelineWidth;
        setTrimEndPx(endPx);
        console.log('Set trim end to full width:', endPx);
      } else {
        const endSeconds = parseTime(initialEnd);
        const endPx = (endSeconds / dur) * timelineWidth;
        setTrimEndPx(endPx);
        console.log('Set trim end from initial:', endPx, 'seconds:', endSeconds);
      }
      
      // Set initial trim start
      if (initialStart && initialStart !== "") {
        const startSeconds = parseTime(initialStart);
        const startPx = (startSeconds / dur) * timelineWidth;
        setTrimStartPx(startPx);
        console.log('Set trim start from initial:', startPx, 'seconds:', startSeconds);
      } else {
        setTrimStartPx(0);
        console.log('Set trim start to 0');
      }
      
      console.log('🎬 Extracting video frames for timeline...');
      
      // Extract frames for preview - more frames for better preview
      const frameCount = 20; // 20 frames for smooth timeline
      const capturedFrames: string[] = [];
      
      for (let i = 0; i < frameCount; i++) {
        const time = (i / (frameCount - 1)) * dur;
        try {
          const frameUrl = await captureFrame(video, time);
          if (frameUrl) {
            capturedFrames.push(frameUrl);
          }
        } catch (err) {
          console.error('Frame capture error:', err);
        }
      }
      
      console.log(`✅ Captured ${capturedFrames.length} frames`);
      setFrames(capturedFrames);
    };
    
    video.onerror = (e) => {
      console.error('Video load error:', e);
    };
    
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [videoFile, initialStart, initialEnd]);

  const captureFrame = (video: HTMLVideoElement, time: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Frame capture timeout'));
      }, 5000);
      
      const handleSeeked = () => {
        try {
          const canvas = document.createElement('canvas');
          // Use video's natural dimensions for better quality
          canvas.width = Math.min(video.videoWidth, 320);
          canvas.height = Math.min(video.videoHeight, 180);
          
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx && canvas.width > 0 && canvas.height > 0) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            clearTimeout(timeoutId);
            video.removeEventListener('seeked', handleSeeked);
            resolve(dataUrl);
          } else {
            clearTimeout(timeoutId);
            video.removeEventListener('seeked', handleSeeked);
            reject(new Error('Failed to get canvas context or invalid dimensions'));
          }
        } catch (err) {
          clearTimeout(timeoutId);
          video.removeEventListener('seeked', handleSeeked);
          reject(err);
        }
      };
      
      video.addEventListener('seeked', handleSeeked, { once: true });
      video.currentTime = time;
    });
  };

  const handleMouseDown = (isStart: boolean) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (isStart) {
      setIsDraggingStart(true);
    } else {
      setIsDraggingEnd(true);
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!timelineRef.current || (!isDraggingStart && !isDraggingEnd)) return;
      
      const rect = timelineRef.current.getBoundingClientRect();
      let newPx = e.clientX - rect.left;
      newPx = Math.max(0, Math.min(newPx, rect.width));
      
      if (isDraggingStart) {
        // Don't allow start to go past end
        setTrimStartPx(Math.min(newPx, trimEndPx - 20));
      } else if (isDraggingEnd) {
        // Don't allow end to go before start
        setTrimEndPx(Math.max(newPx, trimStartPx + 20));
      }
    };
    
    const handleMouseUp = () => {
      if (isDraggingStart || isDraggingEnd) {
        setIsDraggingStart(false);
        setIsDraggingEnd(false);
        
        // Calculate times and notify parent
        if (timelineRef.current && duration > 0) {
          const timelineWidth = timelineRef.current.offsetWidth;
          const startTime = (trimStartPx / timelineWidth) * duration;
          const endTime = (trimEndPx / timelineWidth) * duration;
          onTrimChange(formatTime(startTime), formatTime(endTime));
          
          // Seek video to trim start position
          if (previewVideoRef.current) {
            previewVideoRef.current.currentTime = startTime;
            setCurrentTime(startTime);
          }
        }
      }
    };
    
    if (isDraggingStart || isDraggingEnd) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingStart, isDraggingEnd, trimStartPx, trimEndPx, duration, onTrimChange]);

  const getTrimStartTime = () => {
    if (!duration || !timelineRef.current) return "0:00";
    const timelineWidth = timelineRef.current.offsetWidth;
    return formatTime((trimStartPx / timelineWidth) * duration);
  };

  const getTrimEndTime = () => {
    if (!duration) return "0:00";
    if (!timelineRef.current || !timelineRef.current.offsetWidth) {
      return formatTime(duration);
    }
    const timelineWidth = timelineRef.current.offsetWidth;
    if (trimEndPx === 0) return formatTime(duration); // If not initialized, show full duration
    return formatTime((trimEndPx / timelineWidth) * duration);
  };

  const getTrimDuration = () => {
    if (!duration) return "0:00";
    if (!timelineRef.current || !timelineRef.current.offsetWidth) {
      return formatTime(duration);
    }
    const timelineWidth = timelineRef.current.offsetWidth;
    if (trimEndPx === 0) return formatTime(duration); // If not initialized, show full duration
    const startSeconds = (trimStartPx / timelineWidth) * duration;
    const endSeconds = (trimEndPx / timelineWidth) * duration;
    return formatTime(endSeconds - startSeconds);
  };

  const handlePlayPause = () => {
    if (!previewVideoRef.current) return;
    
    if (isPlaying) {
      previewVideoRef.current.pause();
    } else {
      previewVideoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleVideoEnded = () => {
    setIsPlaying(false);
    // Seek back to trim start instead of beginning
    if (previewVideoRef.current && timelineRef.current && duration > 0) {
      const timelineWidth = timelineRef.current.offsetWidth;
      const startTime = (trimStartPx / timelineWidth) * duration;
      previewVideoRef.current.currentTime = startTime;
      setCurrentTime(startTime);
    }
  };

  const handleTimeUpdate = () => {
    if (!previewVideoRef.current || !timelineRef.current || !duration) return;
    
    const currentVideoTime = previewVideoRef.current.currentTime;
    setCurrentTime(currentVideoTime);
    
    // Calculate trim end time in seconds
    const timelineWidth = timelineRef.current.offsetWidth;
    const trimEndTime = (trimEndPx / timelineWidth) * duration;
    const trimStartTime = (trimStartPx / timelineWidth) * duration;
    
    // If video reaches or exceeds trim end, loop back to trim start
    if (currentVideoTime >= trimEndTime) {
      previewVideoRef.current.currentTime = trimStartTime;
      setCurrentTime(trimStartTime);
    }
  };

  const getPlayheadPosition = () => {
    if (!duration || !timelineRef.current) return trimStartPx;
    const timelineWidth = timelineRef.current.offsetWidth;
    // Calculate position - clamp to visible trim region
    const position = (currentTime / duration) * timelineWidth;
    // Keep playhead within the trim region (between trimStartPx and trimEndPx)
    return Math.max(trimStartPx, Math.min(position, trimEndPx));
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Scissors className="w-5 h-5 text-primary" />
        <h2 className="text-xl font-semibold">Video Trimming (Optional)</h2>
      </div>
      
      <p className="text-sm text-muted-foreground mb-4">
        Preview your video and drag the handles to select the portion you want to keep.
      </p>

      {/* Video Preview */}
      {videoUrl && (
        <div className="relative mb-6 rounded-lg overflow-hidden bg-black">
          <video
            ref={previewVideoRef}
            src={videoUrl}
            className="w-full max-h-[300px] object-contain"
            onEnded={handleVideoEnded}
            onPause={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            onTimeUpdate={handleTimeUpdate}
          />
          <Button
            variant="secondary"
            size="icon"
            className="absolute bottom-4 left-4 h-10 w-10 rounded-full bg-background/80 hover:bg-background"
            onClick={handlePlayPause}
          >
            {isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5 ml-0.5" />
            )}
          </Button>
        </div>
      )}

      {/* Timeline with frames */}
      <div className="space-y-4">
        <div 
          ref={timelineRef}
          className="relative h-24 bg-muted rounded-lg overflow-hidden border-2 border-border"
        >
          {/* Video frames as background */}
          {frames.length > 0 ? (
            <div className="absolute inset-0 flex">
              {frames.map((frame, index) => (
                <div
                  key={index}
                  className="h-full flex-1"
                  style={{ 
                    minWidth: `${100 / frames.length}%`,
                    maxWidth: `${100 / frames.length}%`,
                  }}
                >
                  <img
                    src={frame}
                    alt={`Frame ${index + 1}`}
                    className="h-full w-full object-cover"
                    loading="eager"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-pulse text-muted-foreground text-sm">
                  Loading video frames...
                </div>
              </div>
            </div>
          )}
          
          {/* Dimmed overlay for non-selected portions */}
          <div className="absolute inset-0 pointer-events-none">
            {/* Left dimmed area */}
            <div
              className="absolute top-0 left-0 h-full bg-black/60"
              style={{ width: `${trimStartPx}px` }}
            />
            {/* Right dimmed area */}
            <div
              className="absolute top-0 h-full bg-black/60"
              style={{ 
                left: `${trimEndPx}px`,
                width: `calc(100% - ${trimEndPx}px)`
              }}
            />
          </div>
          
          {/* Selected region highlight */}
          <div
            className="absolute top-0 h-full border-2 border-primary bg-primary/10 pointer-events-none"
            style={{
              left: `${trimStartPx}px`,
              width: `${trimEndPx - trimStartPx}px`
            }}
          />
          
          {/* Start handle */}
          <div
            className={cn(
              "absolute top-0 h-full w-4 bg-primary cursor-ew-resize flex items-center justify-center transition-all",
              isDraggingStart && "w-6 bg-primary/90"
            )}
            style={{ left: `${trimStartPx}px`, transform: 'translateX(-50%)' }}
            onMouseDown={handleMouseDown(true)}
          >
            <div className="w-1 h-12 bg-white rounded-full" />
          </div>
          
          {/* End handle */}
          <div
            className={cn(
              "absolute top-0 h-full w-4 bg-primary cursor-ew-resize flex items-center justify-center transition-all",
              isDraggingEnd && "w-6 bg-primary/90"
            )}
            style={{ left: `${trimEndPx}px`, transform: 'translateX(-50%)' }}
            onMouseDown={handleMouseDown(false)}
          >
            <div className="w-1 h-12 bg-white rounded-full" />
          </div>
          
          {/* Current playhead indicator */}
          <div
            className="absolute top-0 h-full w-0.5 bg-red-500 pointer-events-none z-10 transition-[left] duration-75"
            style={{ left: `${getPlayheadPosition()}px` }}
          >
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full" />
          </div>
          
          {/* Trim end marker - shows where the video will end */}
          <div
            className="absolute top-0 h-full w-0.5 bg-orange-500 pointer-events-none z-10"
            style={{ left: `${trimEndPx}px` }}
          >
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-orange-500 rounded-full" />
          </div>
        </div>
        
        {/* Time display */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Label className="text-muted-foreground">Start:</Label>
            <span className="font-mono font-semibold text-primary">{getTrimStartTime()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-muted-foreground">Duration:</Label>
            <span className="font-mono font-semibold text-primary">{getTrimDuration()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-muted-foreground">End:</Label>
            <span className="font-mono font-semibold text-primary">{getTrimEndTime()}</span>
          </div>
        </div>
      </div>

    </Card>
  );
};
