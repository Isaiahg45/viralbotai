import { useState, useCallback, useEffect } from "react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { extractAudioFromVideo } from "@/lib/audioExtractor";
import { renderEditedVideo } from "@/lib/renderEditedVideo";
import { useNavigate } from "react-router-dom";
import { VideoEditor } from "@/components/VideoEditor";
import { Pencil } from "lucide-react";
import { 
  Upload, 
  Loader2, 
  CheckCircle, 
  XCircle, 
  Copy, 
  Trash2,
  FileVideo,
  RefreshCw,
  Sparkles,
  Crown,
  Zap,
  Coins,
  Scissors,
  Mic,
  FileText,
  Play,
  Download,
  AlertTriangle
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PlatformAdvisor } from "@/components/PlatformAdvisor";
import { Textarea } from "@/components/ui/textarea";
import { uploadResumableToSupabase } from "@/lib/resumableUpload";
import { getVideoLimitForUser } from "@/lib/constants";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface VideoFile {
  file: File;
  id: string;
  description?: string;
}

interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface VideoEditData {
  id: string;
  trimStart: string;
  trimEnd: string;
  aspectRatio: string;
  cropRegion?: CropRegion | null;
  clips?: any[];
  textOverlays?: any[];
  audioTracks?: any[];
  ready: boolean;
}

interface VideoOutput {
  fileName: string;
  status: 'pending' | 'transcribing' | 'generating' | 'saving' | 'success' | 'failed';
  progress: number;
  caption?: string;
  hashtags?: string[];
  title?: string;
  audioSuggestion?: string;
  transcription?: string;
  error?: string;
  videoUrl?: string; // URL to the processed/original video for preview
  videoId?: string; // Reference to the video
  dbVideoId?: string; // ID in processed_videos table
}

const sanitizeFileName = (name: string) =>
  name
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

const normalizeTimeValue = (value?: string | null) => {
  const v = (value || "").trim();
  return v ? v : null;
};

const BulkUpload = () => {
  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [outputs, setOutputs] = useState<VideoOutput[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [overallProgress, setOverallProgress] = useState(0);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [videoEditData, setVideoEditData] = useState<VideoEditData[]>([]);
  const [transcribeEnabled, setTranscribeEnabled] = useState(false);
  const { toast } = useToast();
  const { user, credits, deductCredits, subscriptionData } = useAuth();
  const navigate = useNavigate();

  const CREDITS_PER_VIDEO_WITH_TRANSCRIBE = 7;
  const CREDITS_PER_VIDEO_WITHOUT_TRANSCRIBE = 3;
  const CREDITS_PER_VIDEO = transcribeEnabled ? CREDITS_PER_VIDEO_WITH_TRANSCRIBE : CREDITS_PER_VIDEO_WITHOUT_TRANSCRIBE;
  const MIN_VIDEOS = 3;
  const MAX_VIDEOS = 15;
  
  const [showStoragePaywall, setShowStoragePaywall] = useState(false);
  const [currentVideoCount, setCurrentVideoCount] = useState(0);
  const [videoLimit, setVideoLimit] = useState(5);

  // Admin email that always has access
  const ADMIN_EMAIL = "zaysales442@gmail.com";
  const BULK_ACCESS_USER_IDS = ['4ff8eac4-b7fb-4f1c-982a-96f9a174fed3']; // Rit
  const isAdmin = user?.email === ADMIN_EMAIL;
  const hasBulkBypass = BULK_ACCESS_USER_IDS.includes(user?.id || '');

  // Check subscription - Pro+ or Admin can access
  const isPro = subscriptionData?.product_id && !["free", null, undefined].includes(subscriptionData.product_id);
  const hasAccess = isPro || isAdmin || hasBulkBypass;

  // Check video storage limit on page load
  useEffect(() => {
    const checkVideoStorageLimit = async () => {
      if (!user?.id || isAdmin) return;

      try {
        const { count: videoCount, error: countError } = await supabase
          .from('processed_videos')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id);

        if (countError) {
          console.error('Error checking video count:', countError);
          return;
        }

        const limit = getVideoLimitForUser({
          productId: subscriptionData?.product_id,
          userId: user?.id,
          isAdmin,
        });
        setVideoLimit(limit);
        setCurrentVideoCount(videoCount || 0);
        
        if (videoCount !== null && videoCount >= limit) {
          setShowStoragePaywall(true);
        }
      } catch (err) {
        console.error('Error checking storage limit:', err);
      }
    };

    if (hasAccess) {
      checkVideoStorageLimit();
    }
  }, [user?.id, subscriptionData?.product_id, hasAccess, isAdmin]);

  useEffect(() => {
    if (!hasAccess && subscriptionData !== undefined) {
      toast({
        title: "Premium Feature",
        description: "Bulk Upload is available for Pro subscribers and above.",
        variant: "destructive"
      });
      navigate("/pricing");
    }
  }, [hasAccess, subscriptionData, navigate, toast]);

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files) return;

    const videoFiles = Array.from(files).filter(file => 
      file.type.startsWith('video/')
    );

    if (videoFiles.length === 0) {
      toast({
        title: "Invalid files",
        description: "Please upload video files only.",
        variant: "destructive"
      });
      return;
    }

    const currentCount = videos.length;
    const maxAllowed = MAX_VIDEOS - currentCount;
    
    if (videoFiles.length > maxAllowed) {
      toast({
        title: "Too many files",
        description: `You can only upload ${maxAllowed} more video(s). Maximum is ${MAX_VIDEOS}.`,
        variant: "destructive"
      });
      return;
    }

    const newVideos: VideoFile[] = videoFiles.map(file => ({
      file,
      id: crypto.randomUUID()
    }));

    setVideos(prev => [...prev, ...newVideos]);
    
    const newOutputs: VideoOutput[] = videoFiles.map(file => ({
      fileName: file.name,
      status: 'pending',
      progress: 0
    }));
    setOutputs(prev => [...prev, ...newOutputs]);

  }, [videos.length, toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const removeVideo = (id: string) => {
    const video = videos.find(v => v.id === id);
    if (video) {
      setVideos(prev => prev.filter(v => v.id !== id));
      setOutputs(prev => prev.filter(o => o.fileName !== video.file.name));
    }
  };

  const updateVideoDescription = (id: string, description: string) => {
    setVideos(prev => prev.map(v => 
      v.id === id ? { ...v, description } : v
    ));
  };

  const totalCreditsRequired = videos.length * CREDITS_PER_VIDEO;
  const hasEnoughCredits = credits >= totalCreditsRequired;

  // Transcribe a single video using audio extraction + transcribe-video edge function
  const transcribeVideo = async (video: VideoFile): Promise<string | null> => {
    try {
      // 1. Extract audio locally (much smaller than full video)
      let fileToUpload: Blob = video.file;
      let filePath = `bulk-temp/${video.id}/${video.file.name}`;

      try {
        const audioBlob = await extractAudioFromVideo(video.file);
        fileToUpload = audioBlob;
        filePath = `bulk-temp/${video.id}/audio.mp3`;
        console.log('Using extracted audio for transcription');
      } catch (extractErr) {
        console.warn('Audio extraction failed, falling back to full video:', extractErr);
      }

      // 2. Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from('video-uploads')
        .upload(filePath, fileToUpload, { contentType: fileToUpload.type || 'audio/mpeg' });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        return null;
      }

      // 3. Call transcription function
      const { data, error } = await supabase.functions.invoke('transcribe-video', {
        body: { videoPath: filePath }
      });

      // 4. Clean up temp file
      await supabase.storage.from('video-uploads').remove([filePath]);

      if (error) {
        console.error('Transcription error:', error);
        return null;
      }

      return data?.text || null;
    } catch (err) {
      console.error('Transcription failed:', err);
      return null;
    }
  };

  const handleEditorApply = (videoId: string, data: {
    trimStart: string;
    trimEnd: string;
    aspectRatio: string;
    cropRegion?: CropRegion | null;
    clips?: any[];
    textOverlays?: any[];
    audioTracks?: any[];
  }) => {
    setVideoEditData(prev => {
      const existing = prev.filter(e => e.id !== videoId);
      return [...existing, {
        id: videoId,
        trimStart: data.trimStart,
        trimEnd: data.trimEnd,
        aspectRatio: data.aspectRatio,
        cropRegion: data.cropRegion,
        clips: data.clips,
        textOverlays: data.textOverlays,
        audioTracks: data.audioTracks,
        ready: true,
      }];
    });
    setEditingVideoId(null);
    toast({ title: "Edits Applied", description: "Your video edits have been saved." });
  };

  const generateAll = async (editData?: VideoEditData[]) => {
    if (videos.length < MIN_VIDEOS) {
      toast({
        title: "Not enough videos",
        description: `Please upload at least ${MIN_VIDEOS} videos to use bulk generation.`,
        variant: "destructive"
      });
      return;
    }

    if (!hasEnoughCredits) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${totalCreditsRequired} credits but only have ${credits}. Upgrade your plan for more credits.`,
        variant: "destructive"
      });
      navigate("/pricing");
      return;
    }

    setIsGenerating(true);
    setOverallProgress(0);

    // Generate a unique bulk session ID for this batch
    const bulkSessionId = crypto.randomUUID();

    // Mark all as processing
    setOutputs(prev => prev.map(o => ({ ...o, status: transcribeEnabled ? 'transcribing' as const : 'generating' as const, progress: 0 })));

    const totalVideos = videos.length;
    const editLookup = new Map((editData || []).map((e) => [e.id, e] as const));

    try {
      // Deduct credits first
      const deducted = await deductCredits(totalCreditsRequired, `Bulk generation for ${totalVideos} videos${transcribeEnabled ? ' with transcription' : ''}`);
      if (!deducted) {
        throw new Error('Failed to deduct credits');
      }

      // Process each video using the SAME flow as single video creation
      const batchSize = 2; // Process 2 at a time to avoid overload
      let processedCount = 0;

      for (let i = 0; i < videos.length; i += batchSize) {
        const batch = videos.slice(i, i + batchSize);
        
        const batchPromises = batch.map(async (video, batchIndex) => {
          const globalIndex = i + batchIndex;
          const edits = editLookup.get(video.id);
          
          try {
            // Step 1: Upload video (same path format as single video)
            setOutputs(prev => prev.map((o, idx) => 
              idx === globalIndex ? { ...o, status: 'generating' as const, progress: 10 } : o
            ));

            const safeFileName = sanitizeFileName(video.file.name) || `video_${video.id}.mp4`;
            const storagePath = `${user!.id}/${Date.now()}-${safeFileName}`;

            await uploadResumableToSupabase({
              file: video.file,
              bucket: 'video-uploads',
              objectPath: storagePath,
            });

            setOutputs(prev => prev.map((o, idx) => 
              idx === globalIndex ? { ...o, progress: 30 } : o
            ));

            // Step 2: Transcribe if enabled
            let transcriptionText = '';
            if (transcribeEnabled) {
              setOutputs(prev => prev.map((o, idx) => 
                idx === globalIndex ? { ...o, status: 'transcribing' as const, progress: 40 } : o
              ));
              
              const transcription = await transcribeVideo(video);
              transcriptionText = transcription || '';
              
              setOutputs(prev => prev.map((o, idx) => 
                idx === globalIndex ? { ...o, progress: 55, transcription: transcription || undefined } : o
              ));
            }

            // Step 3: Render edited video if editor edits exist
            const hasEditorEdits = (edits?.clips && edits.clips.length > 0) ||
              (edits?.textOverlays && edits.textOverlays.length > 0) ||
              (edits?.audioTracks && edits.audioTracks.length > 0) ||
              !!edits?.cropRegion;

            let renderedVideoPath: string | undefined;
            const editorEdits = hasEditorEdits ? {
              clips: (edits?.clips || []).map((c: any) => ({ id: c.id, startTime: c.startTime, endTime: c.endTime, timelineStart: c.timelineStart, timelineEnd: c.timelineEnd, volume: c.volume })),
              cropRegion: edits?.cropRegion || undefined,
              textOverlays: (edits?.textOverlays || []).map((t: any) => ({ text: t.text, fontFamily: t.fontFamily, fontSize: t.fontSize, color: t.color, bold: t.bold, italic: t.italic, x: t.x, y: t.y, scale: t.scale })),
              audioTracks: (edits?.audioTracks || []).map((t: any) => ({ name: t.name, duration: t.duration, volume: t.volume, timelineStart: t.timelineStart, trimStart: t.trimStart, trimEnd: t.trimEnd, lane: t.lane })),
            } : undefined;

            if (hasEditorEdits) {
              try {
                const renderedBlob = await renderEditedVideo({
                  sourceFile: video.file,
                  aspectRatio: edits?.aspectRatio || '9:16',
                  cropRegion: edits?.cropRegion || null,
                  clips: edits?.clips || [],
                  textOverlays: edits?.textOverlays || [],
                  audioTracks: edits?.audioTracks || [],
                });
                const editedFile = new File([renderedBlob], `${video.id}-edited.webm`, { type: renderedBlob.type || "video/webm" });
                const editedPath = `${user!.id}/${Date.now()}-${editedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                await uploadResumableToSupabase({
                  file: editedFile,
                  bucket: 'video-uploads',
                  objectPath: editedPath,
                });
                renderedVideoPath = editedPath;
              } catch (renderErr) {
                console.warn('Failed to render edited video, using original:', renderErr);
              }
            }

            // Step 4: Call the SAME process-video edge function as single video
            setOutputs(prev => prev.map((o, idx) => 
              idx === globalIndex ? { ...o, status: 'generating' as const, progress: 65 } : o
            ));

            const response = await supabase.functions.invoke('process-video', {
              body: {
                videoPath: storagePath,
                renderedVideoPath,
                fileName: video.file.name,
                niche: 'Bulk Upload',
                platform: 'General',
                aspectRatio: renderedVideoPath ? undefined : (edits?.aspectRatio || '9:16'),
                targetAudience: 'General audience',
                videoDescription: video.description || '',
                transcriptionText: transcriptionText || undefined,
                includeSubtitles: false,
                trimStart: renderedVideoPath ? undefined : (edits?.trimStart || undefined),
                trimEnd: renderedVideoPath ? undefined : (edits?.trimEnd || undefined),
                userId: user!.id,
                subscriptionTier: subscriptionData?.product_id ? 'pro' : 'free',
                editorEdits,
              }
            });

            if (response.error) {
              throw new Error(response.error.message || 'Processing failed');
            }

            const result = response.data;

            setOutputs(prev => prev.map((o, idx) => 
              idx === globalIndex ? { ...o, status: 'saving' as const, progress: 85 } : o
            ));

            // Step 4: Update the database record with bulk_session_id
            if (result.videoId) {
              const { error: updateError } = await supabase
                .from('processed_videos')
                .update({ bulk_session_id: bulkSessionId })
                .eq('id', result.videoId);

              if (updateError) {
                console.error('Error updating bulk_session_id:', updateError);
              }
            }

            // Create blob URL for immediate preview
            const videoUrl = URL.createObjectURL(video.file);

            setOutputs(prev => prev.map((o, idx) => 
              idx === globalIndex ? {
                ...o,
                status: 'success' as const,
                progress: 100,
                caption: result.analysis?.description || '',
                hashtags: result.analysis?.hashtags || [],
                title: result.analysis?.title || video.file.name,
                transcription: transcriptionText || undefined,
                videoUrl: result.processedVideoUrl || videoUrl,
                videoId: video.id,
                dbVideoId: result.videoId
              } : o
            ));

            return { status: 'success', videoId: result.videoId };

          } catch (err) {
            console.error('Error processing video:', video.file.name, err);
            setOutputs(prev => prev.map((o, idx) => 
              idx === globalIndex ? { 
                ...o, 
                status: 'failed' as const, 
                progress: 100,
                error: err instanceof Error ? err.message : 'Generation failed' 
              } : o
            ));
            return { fileName: video.file.name, status: 'failed', error: 'Generation failed' };
          }
        });

        await Promise.all(batchPromises);
        processedCount += batch.length;
        setOverallProgress(Math.round((processedCount / totalVideos) * 100));
      }

      toast({
        title: "Generation complete! 🎉",
        description: `Successfully generated content for ${totalVideos} videos with AI transcription.`
      });

    } catch (error) {
      console.error('Bulk generation error:', error);
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "Failed to generate content",
        variant: "destructive"
      });
      
      setOutputs(prev => prev.map(o => ({ 
        ...o, 
        status: o.status === 'generating' || o.status === 'transcribing' || o.status === 'saving' ? 'failed' as const : o.status,
        progress: 100,
        error: o.status === 'generating' || o.status === 'transcribing' || o.status === 'saving' ? 'Generation failed' : o.error
      })));
    } finally {
      setIsGenerating(false);
      setOverallProgress(100);
    }
  };

  const retryVideo = async (fileName: string) => {
    const video = videos.find(v => v.file.name === fileName);
    if (!video) return;

    // Check credits for retry
    if (credits < CREDITS_PER_VIDEO) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${CREDITS_PER_VIDEO} credits to retry.`,
        variant: "destructive"
      });
      return;
    }

    setOutputs(prev => prev.map(o => 
      o.fileName === fileName ? { ...o, status: 'generating' as const, progress: 0, error: undefined } : o
    ));

    try {
      const deducted = await deductCredits(CREDITS_PER_VIDEO, `Bulk retry for ${fileName}`);
      if (!deducted) throw new Error('Failed to deduct credits');

      // Step 1: Upload video
      setOutputs(prev => prev.map(o => 
        o.fileName === fileName ? { ...o, progress: 15 } : o
      ));

      const safeFileName = sanitizeFileName(video.file.name) || `video_${video.id}.mp4`;
      const storagePath = `${user!.id}/${Date.now()}-${safeFileName}`;

      await uploadResumableToSupabase({
        file: video.file,
        bucket: 'video-uploads',
        objectPath: storagePath,
      });

      setOutputs(prev => prev.map(o => 
        o.fileName === fileName ? { ...o, progress: 35 } : o
      ));

      // Step 2: Transcribe if enabled
      let transcriptionText = '';
      if (transcribeEnabled) {
        setOutputs(prev => prev.map(o => 
          o.fileName === fileName ? { ...o, status: 'transcribing' as const, progress: 45 } : o
        ));
        const transcription = await transcribeVideo(video);
        transcriptionText = transcription || '';
        setOutputs(prev => prev.map(o => 
          o.fileName === fileName ? { ...o, progress: 55 } : o
        ));
      }

      // Step 3: Call process-video
      setOutputs(prev => prev.map(o => 
        o.fileName === fileName ? { ...o, status: 'generating' as const, progress: 70 } : o
      ));

      const response = await supabase.functions.invoke('process-video', {
        body: {
          videoPath: storagePath,
          fileName: video.file.name,
          niche: 'Bulk Upload',
          platform: 'General',
          aspectRatio: '9:16',
          targetAudience: 'General audience',
          videoDescription: video.description || '',
          transcriptionText: transcriptionText || undefined,
          includeSubtitles: false,
          userId: user!.id,
          subscriptionTier: subscriptionData?.product_id ? 'pro' : 'free'
        }
      });

      if (response.error) throw response.error;

      const result = response.data;
      const videoUrl = URL.createObjectURL(video.file);

      setOutputs(prev => prev.map(o => 
        o.fileName === fileName ? {
          ...o,
          status: 'success' as const,
          progress: 100,
          caption: result.analysis?.description || '',
          hashtags: result.analysis?.hashtags || [],
          title: result.analysis?.title || video.file.name,
          transcription: transcriptionText || undefined,
          videoUrl: result.processedVideoUrl || videoUrl,
          videoId: video.id,
          dbVideoId: result.videoId
        } : o
      ));

      toast({
        title: "Retry successful!",
        description: `${fileName} has been processed.`
      });

    } catch (error) {
      console.error('Retry error:', error);
      setOutputs(prev => prev.map(o => 
        o.fileName === fileName ? { ...o, status: 'failed' as const, progress: 100, error: 'Retry failed' } : o
      ));
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard.`
    });
  };

  const copyAllOutputs = (output: VideoOutput) => {
    const text = `Title: ${output.title || 'N/A'}

Caption: ${output.caption || 'N/A'}

Hashtags: ${output.hashtags ? output.hashtags.map(h => `#${h}`).join(' ') : 'N/A'}

Audio Suggestion: ${output.audioSuggestion || 'N/A'}`;

    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "All outputs copied to clipboard."
    });
  };

  const getStatusIcon = (status: VideoOutput['status']) => {
    switch (status) {
      case 'transcribing':
        return <Mic className="w-3 h-3 animate-pulse" />;
      case 'generating':
      case 'saving':
        return <Loader2 className="w-3 h-3 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-3 h-3" />;
      case 'failed':
        return <XCircle className="w-3 h-3" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: VideoOutput['status']) => {
    switch (status) {
      case 'transcribing': return 'Transcribing...';
      case 'generating': return 'Generating...';
      case 'saving': return 'Saving...';
      case 'success': return 'Complete';
      case 'failed': return 'Failed';
      default: return 'Pending';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-hidden">
      <Navigation />
      
      {/* Video Editor Overlay */}
      {editingVideoId && (() => {
        const editingVideo = videos.find(v => v.id === editingVideoId);
        if (!editingVideo) return null;
        const existingEdit = videoEditData.find(e => e.id === editingVideoId);
        return (
          <VideoEditor
            videoFile={editingVideo.file}
            onClose={() => setEditingVideoId(null)}
            onApply={(data) => handleEditorApply(editingVideoId, data)}
            initialTrimStart={existingEdit?.trimStart}
            initialTrimEnd={existingEdit?.trimEnd}
            initialAspectRatio={existingEdit?.aspectRatio || "9:16"}
            initialCropRegion={existingEdit?.cropRegion ?? undefined}
            initialClips={existingEdit?.clips}
            initialTextOverlays={existingEdit?.textOverlays}
            initialAudioTracks={existingEdit?.audioTracks}
          />
        );
      })()}
      
      {/* Animated background effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-40 right-1/4 w-80 h-80 bg-purple-500/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute bottom-20 left-1/3 w-72 h-72 bg-pink-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>
      
      <main className="flex-1 container mx-auto px-4 py-24 max-w-6xl relative">
        {/* Premium Header with enhanced effects */}
        <div className="relative mb-12 animate-fade-in">
          <div className="absolute -inset-4 bg-gradient-to-r from-primary/30 via-purple-500/20 to-pink-500/30 blur-3xl -z-10 rounded-3xl" />
          
          <div className="flex items-center gap-5 mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary to-purple-600 blur-xl opacity-60 animate-pulse" />
              <div className="relative p-4 rounded-2xl bg-gradient-to-br from-primary via-purple-500 to-pink-500 shadow-2xl shadow-primary/40">
                <Zap className="w-10 h-10 text-white" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-4 flex-wrap">
                <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent drop-shadow-sm">
                  Bulk Upload
                </h1>
                <Badge className="bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 text-white border-0 shadow-xl shadow-orange-500/30 px-4 py-1.5 text-sm animate-pulse">
                  <Crown className="w-4 h-4 mr-1.5" />
                  PRO EXCLUSIVE
                </Badge>
              </div>
              <p className="text-muted-foreground mt-2 text-lg">
                🚀 Upload {MIN_VIDEOS}-{MAX_VIDEOS} videos • <span className="text-primary font-medium">AI transcription</span> analyzes content for <span className="text-purple-400 font-medium">accurate captions</span> & <span className="text-pink-400 font-medium">smart audio suggestions</span>.
              </p>
            </div>
          </div>

          {/* Premium Credits Info Banner */}
          <Card className="p-5 bg-gradient-to-r from-primary/15 via-purple-500/10 to-pink-500/15 border-primary/40 backdrop-blur-sm shadow-xl shadow-primary/10">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg">
                    <Coins className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-base font-semibold">
                      <span className="text-primary font-bold text-lg">{CREDITS_PER_VIDEO} credits</span> per video
                      <span className="text-muted-foreground font-normal"> • {transcribeEnabled ? 'Includes AI transcription & analysis' : 'Basic metadata generation'}</span>
                    </p>
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <Mic className="w-3 h-3 text-primary" />
                      {transcribeEnabled ? 'Audio analyzed for context-aware content generation' : 'Using file metadata only (faster processing)'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="border-primary/60 bg-primary/5 px-4 py-2 text-base">
                    💰 Your Credits: <span className="text-primary font-bold ml-1 text-lg">{credits}</span>
                  </Badge>
                  {videos.length > 0 && (
                    <Badge 
                      variant={hasEnoughCredits ? "default" : "destructive"}
                      className={`px-4 py-2 text-base ${hasEnoughCredits ? "bg-gradient-to-r from-emerald-500 to-green-500" : ""}`}
                    >
                      Required: {totalCreditsRequired}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Transcribe Toggle */}
              <div className="flex items-start gap-4 p-4 rounded-xl bg-card/50 border border-border/50">
                <div className="flex items-center gap-3">
                  <Switch
                    id="transcribe-toggle"
                    checked={transcribeEnabled}
                    onCheckedChange={setTranscribeEnabled}
                    disabled={isGenerating}
                  />
                  <Label htmlFor="transcribe-toggle" className="font-medium cursor-pointer">
                    Transcribe & Analyze Audio
                  </Label>
                </div>
                {transcribeEnabled && (
                  <div className="flex-1 flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-foreground/80">
                      <span className="font-semibold text-amber-500">⏱️ Takes Longer:</span> Processing takes <strong>3-7 minutes per video</strong> depending on length. This is significantly slower than fast mode, but produces much better captions and personalized audio suggestions by analyzing your actual audio content.
                    </p>
                  </div>
                )}
                {!transcribeEnabled && (
                  <div className="flex-1 flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border">
                    <Zap className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold">⚡ Fast Mode:</span> Generates content based on file metadata and manual descriptions only. Faster processing but less accurate captions. Uses {CREDITS_PER_VIDEO_WITHOUT_TRANSCRIBE} credits per video instead of {CREDITS_PER_VIDEO_WITH_TRANSCRIBE}.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Premium Drop Zone with enhanced effects */}
        <Card 
          className={`p-12 mb-10 border-2 border-dashed transition-all duration-500 backdrop-blur-sm ${
            isDragOver 
              ? 'border-primary bg-gradient-to-br from-primary/20 via-purple-500/15 to-pink-500/20 scale-[1.02] shadow-2xl shadow-primary/30' 
              : 'border-primary/40 hover:border-primary/70 bg-gradient-to-br from-card/80 via-secondary/30 to-card/80 hover:shadow-xl hover:shadow-primary/20'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <div className="text-center">
            <div className="relative inline-block mb-8">
              <div className="absolute inset-0 bg-gradient-to-r from-primary via-purple-500 to-pink-500 blur-2xl opacity-40 animate-pulse rounded-full scale-150" />
              <div className="relative p-6 rounded-3xl bg-gradient-to-br from-primary via-purple-500 to-pink-500 shadow-2xl shadow-primary/40">
                <Upload className="w-14 h-14 text-white" />
              </div>
            </div>
            <p className="text-2xl font-bold mb-3 bg-gradient-to-r from-foreground via-primary to-purple-400 bg-clip-text text-transparent">
              Drag & drop your videos here
            </p>
            <p className="text-base text-muted-foreground mb-8">or click to browse your files</p>
            <input
              type="file"
              multiple
              accept="video/*"
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
              id="video-upload"
            />
            <label htmlFor="video-upload">
              <Button 
                asChild 
                size="lg"
                className="bg-gradient-to-r from-primary via-purple-500 to-pink-500 hover:from-primary/90 hover:via-purple-500/90 hover:to-pink-500/90 text-white shadow-xl shadow-primary/30 transition-all hover:scale-105 px-8 py-6 text-lg"
              >
                <span className="cursor-pointer">
                  <Sparkles className="w-5 h-5 mr-2" />
                  Select Videos
                </span>
              </Button>
            </label>
            <div className="flex items-center justify-center gap-6 mt-8 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <FileVideo className="w-4 h-4 text-primary" />
                MP4
              </span>
              <span className="flex items-center gap-1.5">
                <FileVideo className="w-4 h-4 text-purple-400" />
                MOV
              </span>
              <span className="flex items-center gap-1.5">
                <FileVideo className="w-4 h-4 text-pink-400" />
                AVI
              </span>
              <span className="flex items-center gap-1.5">
                <FileVideo className="w-4 h-4 text-amber-400" />
                WebM
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Upload {MIN_VIDEOS}-{MAX_VIDEOS} video files for bulk generation
            </p>
          </div>
        </Card>

        {/* Video List */}
        {videos.length > 0 && (
          <Card className="p-6 mb-8 bg-gradient-to-br from-card to-secondary/20 border-primary/20">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold">Uploaded Videos</h2>
                <Badge variant="outline" className="border-primary/50">
                  {videos.length}/{MAX_VIDEOS}
                </Badge>
              </div>
              <div className="flex items-center gap-3">
                {/* Generate Button */}
                <Button 
                  onClick={() => generateAll(videoEditData)} 
                  disabled={isGenerating || videos.length < MIN_VIDEOS || !hasEnoughCredits}
                  className="bg-gradient-to-r from-primary via-purple-500 to-pink-500 hover:from-primary/90 hover:via-purple-500/90 hover:to-pink-500/90 shadow-lg shadow-primary/30 transition-all hover:scale-105"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Generate All Content
                    </>
                  )}
                </Button>
              </div>
            </div>
            
            {videos.length < MIN_VIDEOS && (
              <div className="p-3 mb-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
                <p className="text-sm text-amber-400 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Add at least {MIN_VIDEOS - videos.length} more video(s) to start generating.
                </p>
              </div>
            )}

            {!hasEnoughCredits && videos.length >= MIN_VIDEOS && (
              <div className="p-3 mb-4 rounded-lg bg-destructive/10 border border-destructive/30">
                <p className="text-sm text-destructive flex items-center gap-2">
                  <Coins className="w-4 h-4" />
                  Not enough credits. You need {totalCreditsRequired} but have {credits}.
                  <Button 
                    variant="link" 
                    className="text-destructive p-0 h-auto" 
                    onClick={() => navigate("/pricing")}
                  >
                    Upgrade now
                  </Button>
                </p>
              </div>
            )}

            {/* Overall Progress */}
            {isGenerating && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Overall Progress</span>
                  <span className="text-sm text-primary font-bold">{overallProgress}%</span>
                </div>
                <Progress value={overallProgress} className="h-3 bg-secondary" />
              </div>
            )}

            <div className="space-y-4">
              {videos.map((video, index) => {
                const output = outputs[index];
                return (
                  <div 
                    key={video.id}
                    className="relative p-4 bg-gradient-to-r from-secondary/50 to-secondary/30 rounded-xl border border-primary/10 hover:border-primary/30 transition-all"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className="p-2 rounded-lg bg-primary/10 mt-1">
                          <FileVideo className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-3">
                          <div>
                            <span className="text-sm font-medium truncate block">
                              {video.file.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {(video.file.size / 1024 / 1024).toFixed(1)} MB
                            </span>
                          </div>
                          
                          {/* Description Input */}
                          <div className="space-y-1.5">
                            <label className="text-xs text-muted-foreground flex items-center gap-1.5">
                              <FileText className="w-3 h-3" />
                              Description (optional - helps if video has no sound)
                            </label>
                            <Textarea
                              placeholder="Describe what happens in this video to help generate better captions..."
                              value={video.description || ''}
                              onChange={(e) => updateVideoDescription(video.id, e.target.value)}
                              disabled={isGenerating}
                              className="text-sm min-h-[60px] bg-background/50 border-primary/20 focus:border-primary/50 resize-none"
                              maxLength={500}
                            />
                            <p className="text-xs text-muted-foreground text-right">
                              {(video.description?.length || 0)}/500
                            </p>
                          </div>
                        </div>
                        
                        {/* Status & Progress */}
                        <div className="flex flex-col items-end gap-2">
                          {output?.status === 'transcribing' && (
                            <div className="flex items-center gap-3">
                              <div className="w-24">
                                <Progress value={output.progress} className="h-2" />
                              </div>
                              <Badge variant="secondary" className="gap-1 animate-pulse bg-blue-500/20 text-blue-400">
                                <Mic className="w-3 h-3" />
                                {output.progress}%
                              </Badge>
                            </div>
                          )}
                          {(output?.status === 'generating' || output?.status === 'saving') && (
                            <div className="flex items-center gap-3">
                              <div className="w-24">
                                <Progress value={output.progress} className="h-2" />
                              </div>
                              <Badge variant="secondary" className="gap-1 animate-pulse bg-purple-500/20 text-purple-400">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                {output.status === 'saving' ? 'Saving...' : `${output.progress}%`}
                              </Badge>
                            </div>
                          )}
                          {output?.status === 'success' && (
                            <Badge className="gap-1 bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                              <CheckCircle className="w-3 h-3" />
                              Complete
                            </Badge>
                          )}
                          {output?.status === 'failed' && (
                            <Badge variant="destructive" className="gap-1">
                              <XCircle className="w-3 h-3" />
                              Failed
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingVideoId(video.id)}
                          disabled={isGenerating}
                          className="gap-1.5 border-purple-500/50 hover:bg-purple-500/10 text-purple-400"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit Video
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => removeVideo(video.id)}
                          disabled={isGenerating}
                          className="hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Results */}
        {outputs.some(o => o.status === 'success' || o.status === 'failed') && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent">
                Generated Content
              </h2>
            </div>
            
            {outputs.map((output, index) => (
              <Card 
                key={output.fileName + index} 
                className={`p-6 transition-all ${
                  output.status === 'success' 
                    ? 'bg-gradient-to-br from-card to-emerald-500/5 border-emerald-500/20' 
                    : output.status === 'failed'
                    ? 'bg-gradient-to-br from-card to-destructive/5 border-destructive/20'
                    : 'bg-card'
                }`}
              >
                <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${output.status === 'success' ? 'bg-emerald-500/10' : 'bg-destructive/10'}`}>
                      <FileVideo className={`w-5 h-5 ${output.status === 'success' ? 'text-emerald-400' : 'text-destructive'}`} />
                    </div>
                    <span className="font-medium">{output.fileName}</span>
                    {output.status === 'transcribing' && (
                      <Badge variant="secondary" className="gap-1 bg-blue-500/20 text-blue-400">
                        <Mic className="w-3 h-3 animate-pulse" />
                        Transcribing
                      </Badge>
                    )}
                    {output.status === 'generating' && (
                      <Badge variant="secondary" className="gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        {output.progress}%
                      </Badge>
                    )}
                    {output.status === 'success' && (
                      <Badge className="gap-1 bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                        <CheckCircle className="w-3 h-3" />
                        Generated
                      </Badge>
                    )}
                    {output.status === 'failed' && (
                      <Badge variant="destructive" className="gap-1">
                        <XCircle className="w-3 h-3" />
                        Failed
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {output.status === 'failed' && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => retryVideo(output.fileName)}
                        className="gap-1 border-primary/50 hover:bg-primary/10"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Retry ({CREDITS_PER_VIDEO} credits)
                      </Button>
                    )}
                    
                    {output.status === 'success' && (
                      <Button 
                        size="sm" 
                        onClick={() => copyAllOutputs(output)}
                        className="gap-1 bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90"
                      >
                        <Copy className="w-3 h-3" />
                        Copy All
                      </Button>
                    )}
                  </div>
                </div>

                {output.error && (
                  <p className="text-sm text-destructive mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                    {output.error}
                  </p>
                )}

                {output.status === 'success' && (
                  <div className="space-y-4">
                    {/* Video Preview Section */}
                    {output.videoUrl && (
                      <div className="relative rounded-xl overflow-hidden bg-black/50 border border-primary/20">
                        <video
                          src={output.videoUrl}
                          controls
                          className="w-full max-h-[300px] object-contain"
                          preload="metadata"
                        />
                        <div className="absolute top-3 left-3">
                          <Badge className="bg-primary/80 backdrop-blur-sm">
                            <Play className="w-3 h-3 mr-1" />
                            Your Clip
                          </Badge>
                        </div>
                        <a
                          href={output.videoUrl}
                          download={output.fileName}
                          className="absolute top-3 right-3"
                        >
                          <Button size="sm" variant="secondary" className="gap-1.5 shadow-lg">
                            <Download className="w-3 h-3" />
                            Download
                          </Button>
                        </a>
                      </div>
                    )}

                    <div className="grid gap-4 md:grid-cols-2">
                      {/* Title */}
                      <div className="space-y-2 p-4 rounded-lg bg-secondary/30 border border-primary/10">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-primary uppercase tracking-wider">
                            Title / Hook
                          </label>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 px-2 hover:bg-primary/10"
                            onClick={() => copyToClipboard(output.title || '', 'Title')}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        <p className="text-sm">{output.title}</p>
                      </div>

                      {/* Audio Suggestion */}
                      <div className="space-y-2 p-4 rounded-lg bg-gradient-to-br from-secondary/30 to-purple-500/10 border border-purple-500/20">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-purple-400 uppercase tracking-wider flex items-center gap-1">
                            <Mic className="w-3 h-3" />
                            AI Audio Suggestion
                          </label>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 px-2 hover:bg-primary/10"
                            onClick={() => copyToClipboard(output.audioSuggestion || '', 'Audio')}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        <p className="text-sm">{output.audioSuggestion}</p>
                      </div>

                      {/* Caption */}
                      <div className="space-y-2 p-4 rounded-lg bg-secondary/30 border border-primary/10 md:col-span-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-primary uppercase tracking-wider">
                            Caption
                          </label>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 px-2 hover:bg-primary/10"
                            onClick={() => copyToClipboard(output.caption || '', 'Caption')}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        <p className="text-sm">{output.caption}</p>
                      </div>

                      {/* Hashtags */}
                      <div className="space-y-2 p-4 rounded-lg bg-secondary/30 border border-primary/10 md:col-span-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-primary uppercase tracking-wider">
                            Hashtags
                          </label>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 px-2 hover:bg-primary/10"
                            onClick={() => copyToClipboard(
                              output.hashtags?.map(h => `#${h}`).join(' ') || '', 
                              'Hashtags'
                            )}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {output.hashtags?.map((tag, i) => (
                            <Badge 
                              key={i} 
                              variant="outline" 
                              className="text-xs border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors"
                            >
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {/* Platform Advisor */}
                      <div className="md:col-span-2">
                        <PlatformAdvisor
                          transcription={output.transcription}
                          description={videos.find(v => v.file.name === output.fileName)?.description}
                          fileName={output.fileName}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>

      <Footer />

      {/* Storage Limit Paywall */}
      <AlertDialog open={showStoragePaywall} onOpenChange={setShowStoragePaywall}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-xl">
              Storage Limit Reached
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-base">
              You've reached your video storage limit ({currentVideoCount}/{videoLimit} videos). 
              Delete videos from your dashboard or upgrade your plan to store more videos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => navigate('/dashboard')}
              className="w-full sm:w-auto"
            >
              Go to Dashboard
            </Button>
            <Button
              onClick={() => navigate('/pricing')}
              className="w-full sm:w-auto"
            >
              <Crown className="w-4 h-4 mr-2" />
              Upgrade Plan
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default BulkUpload;
