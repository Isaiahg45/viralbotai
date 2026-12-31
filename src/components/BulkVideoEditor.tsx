import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { 
  Play, 
  Pause, 
  Scissors, 
  ChevronRight, 
  ChevronLeft,
  Check,
  SkipForward,
  Crop,
  FileVideo
} from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoFile {
  file: File;
  id: string;
}

interface VideoEditData {
  id: string;
  trimStart: string;
  trimEnd: string;
  aspectRatio: string;
  ready: boolean;
}

interface BulkVideoEditorProps {
  videos: VideoFile[];
  onComplete: (editData: VideoEditData[]) => void;
  onCancel: () => void;
  open: boolean;
}

export const BulkVideoEditor = ({ videos, onComplete, onCancel, open }: BulkVideoEditorProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [editData, setEditData] = useState<VideoEditData[]>([]);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [trimStartPx, setTrimStartPx] = useState(0);
  const [trimEndPx, setTrimEndPx] = useState(0);
  const [isDraggingStart, setIsDraggingStart] = useState(false);
  const [isDraggingEnd, setIsDraggingEnd] = useState(false);
  const [frames, setFrames] = useState<string[]>([]);
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [isLoadingFrames, setIsLoadingFrames] = useState(true);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  
  const currentVideo = videos[currentIndex];
  
  // Initialize edit data for all videos
  useEffect(() => {
    if (videos.length > 0 && editData.length === 0) {
      setEditData(videos.map(v => ({
        id: v.id,
        trimStart: "0:00",
        trimEnd: "",
        aspectRatio: "9:16",
        ready: false
      })));
    }
  }, [videos, editData.length]);
  
  // Load current video
  useEffect(() => {
    if (!currentVideo) return;
    
    // Cleanup previous URL
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    
    const url = URL.createObjectURL(currentVideo.file);
    setVideoUrl(url);
    setIsLoadingFrames(true);
    setFrames([]);
    setTrimStartPx(0);
    setTrimEndPx(0);
    
    // Get existing edit data for this video
    const existingData = editData.find(e => e.id === currentVideo.id);
    if (existingData && existingData.aspectRatio) {
      setAspectRatio(existingData.aspectRatio);
    } else {
      setAspectRatio("9:16");
    }
    
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [currentIndex, currentVideo?.id]);
  
  // Extract frames when video loads
  useEffect(() => {
    if (!videoUrl) return;
    
    const video = document.createElement('video');
    video.preload = 'auto';
    video.src = videoUrl;
    video.muted = true;
    
    video.onloadeddata = async () => {
      const dur = video.duration;
      setDuration(dur);
      
      // Wait for timeline ref
      let timelineWidth = 0;
      for (let i = 0; i < 10; i++) {
        await new Promise(resolve => setTimeout(resolve, 50));
        timelineWidth = timelineRef.current?.offsetWidth || 0;
        if (timelineWidth > 0) break;
      }
      if (timelineWidth === 0) timelineWidth = 500;
      
      // Get existing trim data or set defaults
      const existingData = editData.find(e => e.id === currentVideo?.id);
      if (existingData && existingData.trimEnd) {
        const endSeconds = parseTime(existingData.trimEnd);
        setTrimEndPx((endSeconds / dur) * timelineWidth);
        const startSeconds = parseTime(existingData.trimStart);
        setTrimStartPx((startSeconds / dur) * timelineWidth);
      } else {
        setTrimEndPx(timelineWidth);
        setTrimStartPx(0);
      }
      
      // Extract frames
      const frameCount = 15;
      const capturedFrames: string[] = [];
      
      for (let i = 0; i < frameCount; i++) {
        const time = (i / (frameCount - 1)) * dur;
        try {
          const frameUrl = await captureFrame(video, time);
          if (frameUrl) capturedFrames.push(frameUrl);
        } catch (err) {
          console.error('Frame capture error:', err);
        }
      }
      
      setFrames(capturedFrames);
      setIsLoadingFrames(false);
    };
    
    video.onerror = () => {
      console.error('Video load error');
      setIsLoadingFrames(false);
    };
  }, [videoUrl, currentVideo?.id]);
  
  const captureFrame = (video: HTMLVideoElement, time: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => reject(new Error('Timeout')), 5000);
      
      const handleSeeked = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = Math.min(video.videoWidth, 320);
          canvas.height = Math.min(video.videoHeight, 180);
          
          const ctx = canvas.getContext('2d');
          if (ctx && canvas.width > 0 && canvas.height > 0) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
            clearTimeout(timeoutId);
            video.removeEventListener('seeked', handleSeeked);
            resolve(dataUrl);
          } else {
            clearTimeout(timeoutId);
            video.removeEventListener('seeked', handleSeeked);
            reject(new Error('Canvas error'));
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
  
  const parseTime = (time: string): number => {
    if (!time) return 0;
    const parts = time.split(':').map(Number);
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  };
  
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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
        setTrimStartPx(Math.min(newPx, trimEndPx - 20));
      } else if (isDraggingEnd) {
        setTrimEndPx(Math.max(newPx, trimStartPx + 20));
      }
    };
    
    const handleMouseUp = () => {
      setIsDraggingStart(false);
      setIsDraggingEnd(false);
    };
    
    if (isDraggingStart || isDraggingEnd) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingStart, isDraggingEnd, trimStartPx, trimEndPx]);
  
  const getTrimTime = (px: number) => {
    if (!duration || !timelineRef.current) return "0:00";
    const timelineWidth = timelineRef.current.offsetWidth;
    return formatTime((px / timelineWidth) * duration);
  };
  
  const getTrimDuration = () => {
    if (!duration || !timelineRef.current) return "0:00";
    const timelineWidth = timelineRef.current.offsetWidth;
    const startSeconds = (trimStartPx / timelineWidth) * duration;
    const endSeconds = (trimEndPx / timelineWidth) * duration;
    return formatTime(endSeconds - startSeconds);
  };
  
  const handlePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };
  
  const handleTimeUpdate = () => {
    if (!videoRef.current || !timelineRef.current || !duration) return;
    
    const currentVideoTime = videoRef.current.currentTime;
    setCurrentTime(currentVideoTime);
    
    const timelineWidth = timelineRef.current.offsetWidth;
    const trimEndTime = (trimEndPx / timelineWidth) * duration;
    const trimStartTime = (trimStartPx / timelineWidth) * duration;
    
    if (currentVideoTime >= trimEndTime) {
      videoRef.current.currentTime = trimStartTime;
      setCurrentTime(trimStartTime);
    }
  };
  
  const getPlayheadPosition = () => {
    if (!duration || !timelineRef.current) return trimStartPx;
    const timelineWidth = timelineRef.current.offsetWidth;
    // Calculate position and clamp within the trim region
    const position = (currentTime / duration) * timelineWidth;
    return Math.max(trimStartPx, Math.min(position, trimEndPx));
  };
  
  const saveCurrentVideo = () => {
    if (!currentVideo || !timelineRef.current || !duration) return;
    
    const timelineWidth = timelineRef.current.offsetWidth;
    const startTime = formatTime((trimStartPx / timelineWidth) * duration);
    const endTime = formatTime((trimEndPx / timelineWidth) * duration);
    
    setEditData(prev => prev.map(e => 
      e.id === currentVideo.id 
        ? { ...e, trimStart: startTime, trimEnd: endTime, aspectRatio, ready: true }
        : e
    ));
  };
  
  const handleNext = () => {
    saveCurrentVideo();
    if (currentIndex < videos.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };
  
  const handlePrevious = () => {
    saveCurrentVideo();
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };
  
  const handleSkip = () => {
    // Mark as ready without trimming (full video)
    if (!currentVideo) return;
    
    setEditData(prev => prev.map(e => 
      e.id === currentVideo.id 
        ? { ...e, trimStart: "0:00", trimEnd: formatTime(duration), aspectRatio, ready: true }
        : e
    ));
    
    if (currentIndex < videos.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };
  
  const handleFinish = () => {
    saveCurrentVideo();
    
    // Update the final video if not already marked ready
    const finalData = editData.map((e, idx) => {
      if (idx === currentIndex && !e.ready && currentVideo && timelineRef.current && duration) {
        const timelineWidth = timelineRef.current.offsetWidth;
        return {
          ...e,
          trimStart: formatTime((trimStartPx / timelineWidth) * duration),
          trimEnd: formatTime((trimEndPx / timelineWidth) * duration),
          aspectRatio,
          ready: true
        };
      }
      // Mark any unedited videos as ready with full duration
      if (!e.ready) {
        return { ...e, ready: true };
      }
      return e;
    });
    
    onComplete(finalData);
  };
  
  const completedCount = editData.filter(e => e.ready).length;
  
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-background to-secondary/20">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Scissors className="w-5 h-5 text-primary" />
            </div>
            <span className="bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent">
              Edit Video {currentIndex + 1} of {videos.length}
            </span>
            <Badge variant="outline" className="ml-auto">
              {completedCount}/{videos.length} Ready
            </Badge>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Progress indicator */}
          <div className="flex gap-1.5">
            {videos.map((_, idx) => (
              <div 
                key={idx}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-all",
                  idx < currentIndex ? "bg-green-500" :
                  idx === currentIndex ? "bg-primary" :
                  editData[idx]?.ready ? "bg-green-500/50" : "bg-muted"
                )}
              />
            ))}
          </div>
          
          {/* Current video info */}
          <Card className="p-4 bg-secondary/30 border-primary/20">
            <div className="flex items-center gap-3">
              <FileVideo className="w-5 h-5 text-primary" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{currentVideo?.file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {currentVideo?.file.size ? `${(currentVideo.file.size / 1024 / 1024).toFixed(1)} MB` : ''} 
                  {duration > 0 && ` • ${formatTime(duration)} total`}
                </p>
              </div>
            </div>
          </Card>
          
          {/* Video Preview */}
          {videoUrl && (
            <div className="relative rounded-xl overflow-hidden bg-black">
              <video
                ref={videoRef}
                src={videoUrl}
                className="w-full max-h-[280px] object-contain"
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
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
              </Button>
            </div>
          )}
          
          {/* Timeline */}
          <div className="space-y-3">
            <div 
              ref={timelineRef}
              className="relative h-20 bg-muted rounded-lg overflow-hidden border-2 border-border"
            >
              {/* Frames */}
              {frames.length > 0 ? (
                <div className="absolute inset-0 flex">
                  {frames.map((frame, index) => (
                    <div
                      key={index}
                      className="h-full flex-1"
                      style={{ minWidth: `${100 / frames.length}%`, maxWidth: `${100 / frames.length}%` }}
                    >
                      <img src={frame} alt="" className="h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="animate-pulse text-muted-foreground text-sm">
                    {isLoadingFrames ? "Loading frames..." : "No frames available"}
                  </div>
                </div>
              )}
              
              {/* Dimmed areas */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 left-0 h-full bg-black/60" style={{ width: `${trimStartPx}px` }} />
                <div className="absolute top-0 h-full bg-black/60" style={{ left: `${trimEndPx}px`, width: `calc(100% - ${trimEndPx}px)` }} />
              </div>
              
              {/* Selected region */}
              <div
                className="absolute top-0 h-full border-2 border-primary bg-primary/10 pointer-events-none"
                style={{ left: `${trimStartPx}px`, width: `${trimEndPx - trimStartPx}px` }}
              />
              
              {/* Start handle */}
              <div
                className={cn(
                  "absolute top-0 h-full w-4 bg-green-500 cursor-ew-resize flex items-center justify-center transition-all",
                  isDraggingStart && "w-6 bg-green-400"
                )}
                style={{ left: `${trimStartPx}px`, transform: 'translateX(-50%)' }}
                onMouseDown={handleMouseDown(true)}
              >
                <div className="w-1 h-10 bg-white rounded-full" />
              </div>
              
              {/* End handle */}
              <div
                className={cn(
                  "absolute top-0 h-full w-4 bg-orange-500 cursor-ew-resize flex items-center justify-center transition-all",
                  isDraggingEnd && "w-6 bg-orange-400"
                )}
                style={{ left: `${trimEndPx}px`, transform: 'translateX(-50%)' }}
                onMouseDown={handleMouseDown(false)}
              >
                <div className="w-1 h-10 bg-white rounded-full" />
              </div>
              
              {/* Playhead */}
              <div
                className="absolute top-0 h-full w-0.5 bg-red-500 pointer-events-none z-10"
                style={{ left: `${getPlayheadPosition()}px` }}
              >
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full" />
              </div>
            </div>
            
            {/* Time display */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Start:</span>
                <span className="font-mono font-semibold text-green-500">{getTrimTime(trimStartPx)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Duration:</span>
                <span className="font-mono font-semibold text-primary">{getTrimDuration()}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">End:</span>
                <span className="font-mono font-semibold text-orange-500">{getTrimTime(trimEndPx)}</span>
              </div>
            </div>
          </div>
          
          {/* Aspect Ratio Selection */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Crop className="w-4 h-4 text-primary" />
              Aspect Ratio
            </Label>
            <Select value={aspectRatio} onValueChange={setAspectRatio}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select aspect ratio" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="9:16">9:16 (TikTok, Reels, Shorts)</SelectItem>
                <SelectItem value="16:9">16:9 (YouTube, Landscape)</SelectItem>
                <SelectItem value="1:1">1:1 (Square, Instagram)</SelectItem>
                <SelectItem value="4:5">4:5 (Instagram Portrait)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {/* Navigation buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            
            <Button
              variant="ghost"
              onClick={handleSkip}
              className="gap-2 text-muted-foreground hover:text-foreground"
            >
              <SkipForward className="w-4 h-4" />
              Skip (Use Full Video)
            </Button>
            
            {currentIndex < videos.length - 1 ? (
              <Button
                onClick={handleNext}
                className="gap-2 bg-gradient-to-r from-primary to-purple-500"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                onClick={handleFinish}
                className="gap-2 bg-gradient-to-r from-green-500 to-emerald-500"
              >
                <Check className="w-4 h-4" />
                Finish & Generate
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
