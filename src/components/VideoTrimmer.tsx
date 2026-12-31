import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Scissors, Play, Pause } from "lucide-react";

interface VideoTrimmerProps {
  videoUrl: string;
  duration: number;
  initialStart?: string | null;
  initialEnd?: string | null;
  onTrimChange: (start: string, end: string) => void;
}

export const VideoTrimmer = ({ 
  videoUrl, 
  duration,
  initialStart,
  initialEnd,
  onTrimChange 
}: VideoTrimmerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Parse MM:SS to seconds
  const parseTime = (time: string | null): number => {
    if (!time) return 0;
    const [minutes, seconds] = time.split(':').map(Number);
    return minutes * 60 + seconds;
  };
  
  // Format seconds to MM:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const [trimStart, setTrimStart] = useState(parseTime(initialStart));
  const [trimEnd, setTrimEnd] = useState(initialEnd ? parseTime(initialEnd) : duration);
  const [currentTime, setCurrentTime] = useState(trimStart);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = trimStart;
    }
  }, [trimStart]);

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const time = videoRef.current.currentTime;
      setCurrentTime(time);
      
      // Loop between trim points
      if (time >= trimEnd) {
        videoRef.current.currentTime = trimStart;
        setCurrentTime(trimStart);
      }
    }
  };

  const handleTrimChange = (values: number[]) => {
    const [start, end] = values;
    setTrimStart(start);
    setTrimEnd(end);
    
    // Update parent component
    onTrimChange(formatTime(start), formatTime(end));
    
    // Update video position if outside new range
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime;
      if (currentTime < start || currentTime > end) {
        videoRef.current.currentTime = start;
        setCurrentTime(start);
      }
    }
  };

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Scissors className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold">Trim Video</h3>
      </div>
      
      {/* Video Preview */}
      <div className="relative bg-black rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full max-h-[300px] object-contain"
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => setIsPlaying(false)}
        />
        <Button
          variant="ghost"
          size="icon"
          className="absolute bottom-4 right-4 bg-black/50 hover:bg-black/70"
          onClick={handlePlayPause}
        >
          {isPlaying ? (
            <Pause className="w-6 h-6 text-white" />
          ) : (
            <Play className="w-6 h-6 text-white" />
          )}
        </Button>
      </div>

      {/* Timeline Trimmer */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">
          Drag handles to select trim range
        </Label>
        
        <div className="relative px-2">
          {/* Timeline visualization */}
          <div className="h-12 bg-muted rounded-lg relative mb-2">
            {/* Selected range highlight */}
            <div
              className="absolute top-0 h-full bg-primary/20 rounded-lg"
              style={{
                left: `${(trimStart / duration) * 100}%`,
                width: `${((trimEnd - trimStart) / duration) * 100}%`,
              }}
            />
            
            {/* Current time indicator */}
            <div
              className="absolute top-0 h-full w-0.5 bg-primary"
              style={{
                left: `${(currentTime / duration) * 100}%`,
              }}
            />
            
            {/* Time markers */}
            <div className="absolute inset-0 flex items-center justify-between px-2 text-xs text-muted-foreground">
              <span>0:00</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
          
          {/* Dual range slider */}
          <Slider
            min={0}
            max={duration}
            step={0.1}
            value={[trimStart, trimEnd]}
            onValueChange={handleTrimChange}
            className="py-4"
          />
        </div>
        
        {/* Time display */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Label className="text-muted-foreground">Start:</Label>
            <span className="font-mono font-semibold">{formatTime(trimStart)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-muted-foreground">End:</Label>
            <span className="font-mono font-semibold">{formatTime(trimEnd)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-muted-foreground">Duration:</Label>
            <span className="font-mono font-semibold text-primary">
              {formatTime(trimEnd - trimStart)}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};
