import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { useNotifications } from "@/hooks/useNotifications";
import { ArrowLeft, Copy, Sparkles, Hash, Upload, Calendar, Clock, Video, X, Plus, Crown, Facebook, Instagram, Youtube, Music, Linkedin, Camera, Globe, Coins, Gift, FileText, Target } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Navigation } from "@/components/Navigation";
import { useAuth } from "@/hooks/useAuth";
import { DailyCreditsButton } from "@/components/DailyCreditsButton";
import { supabase } from "@/integrations/supabase/client";

import { VideoEditor } from "@/components/VideoEditor";
import { getVideoLimitForUser, isFreeTier, isEnterpriseTier, CREDIT_LIMITS, PRICE_IDS } from "@/lib/constants";
import { Pencil } from "lucide-react";
import { uploadResumableToSupabase } from "@/lib/resumableUpload";
import { renderEditedVideo } from "@/lib/renderEditedVideo";


const niches = [
  "Sports",
  "Gaming Clips", 
  "Stream",
  "Storytelling",
  "Informational",
  "Motivational",
  "Finance",
  "Humor",
  "Compilation",
  "Product",
  "ASMR",
  "Educational",
  "Discussion",
  "Reactions",
  "Edits",
  "Action",
  "Movie Clips",
  "Anime",
  "Podcast",
  "Other"
];

// Custom icon components for social platforms
const TikTokIcon = () => (
  <svg viewBox="0 0 32 32" className="w-4 h-4" fill="currentColor">
    <path d="M16.656 1.029c1.637-0.025 3.262-0.012 4.886-0.025 0.054 2.031 0.878 3.859 2.189 5.213l-0.002-0.002c1.411 1.271 3.247 2.095 5.271 2.235l0.028 0.002v5.036c-1.912-0.048-3.71-0.489-5.331-1.247l0.082 0.034c-0.784-0.377-1.447-0.764-2.077-1.196l0.052 0.034c-0.012 3.649 0.012 7.298-0.025 10.934-0.103 1.853-0.719 3.543-1.707 4.954l0.020-0.031c-1.652 2.366-4.328 3.919-7.371 4.011l-0.014 0c-0.123 0.006-0.268 0.009-0.414 0.009-1.73 0-3.347-0.482-4.725-1.319l0.040 0.023c-2.508-1.509-4.238-4.091-4.558-7.094l-0.004-0.041c-0.025-0.625-0.037-1.25-0.012-1.862 0.49-4.779 4.494-8.476 9.361-8.476 0.547 0 1.083 0.047 1.604 0.136l-0.056-0.008c0.025 1.849-0.050 3.699-0.050 5.548-0.423-0.153-0.911-0.242-1.42-0.242-1.868 0-3.457 1.194-4.045 2.861l-0.009 0.030c-0.133 0.427-0.21 0.918-0.21 1.426 0 0.206 0.013 0.41 0.037 0.61l-0.002-0.024c0.332 2.046 2.086 3.59 4.201 3.59 0.061 0 0.121-0.001 0.181-0.004l-0.009 0c1.463-0.044 2.733-0.831 3.451-1.994l0.010-0.018c0.267-0.372 0.45-0.822 0.511-1.311l0.001-0.014c0.125-2.237 0.075-4.461 0.087-6.698 0.012-5.036-0.012-10.060 0.025-15.083z"/>
  </svg>
);

const XIcon = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const platforms = [
  { id: "General", name: "General", icon: Globe },
  { id: "Facebook", name: "Facebook", icon: Facebook },
  { id: "Instagram", name: "Instagram", icon: Instagram },
  { id: "YouTube", name: "YouTube", icon: Youtube },
  { id: "TikTok", name: "TikTok", icon: TikTokIcon },
  { id: "LinkedIn", name: "LinkedIn", icon: Linkedin },
  { id: "Twitter", name: "X", icon: XIcon },
];

const audienceTags = [
  "Men's casual wearers", "Streetwear enthusiasts", "Fitness and workout fans", "Travel and vacationers",
  "Fall and spring layers", "Comfort-focused shoppers", "Athleisure trend followers"
];


interface VideoFile {
  file: File;
  id: string;
  name: string;
  size: number;
  duration?: number;
}

interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

const CreateVideo = () => {
  const [uploadedVideos, setUploadedVideos] = useState<VideoFile[]>([]);
  const [selectedNiches, setSelectedNiches] = useState<string[]>([]);
  const [customNiche, setCustomNiche] = useState("");
  const [trimStart, setTrimStart] = useState("");
  const [trimEnd, setTrimEnd] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [selectedAspectRatio, setSelectedAspectRatio] = useState("16:9");
  const [editorCropRegion, setEditorCropRegion] = useState<CropRegion | null>(null);
  const [editorClips, setEditorClips] = useState<any[]>([]);
  const [editorTextOverlays, setEditorTextOverlays] = useState<any[]>([]);
  const [editorAudioTracks, setEditorAudioTracks] = useState<any[]>([]);
  const [renderedPreviewUrl, setRenderedPreviewUrl] = useState("");
  const [renderedEditedFile, setRenderedEditedFile] = useState<File | null>(null);
  const [isRenderingEditedPreview, setIsRenderingEditedPreview] = useState(false);
  const [targetAudience, setTargetAudience] = useState("");
  const [videoDescription, setVideoDescription] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [paywallReason, setPaywallReason] = useState<'storage' | 'credits'>('storage');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingStage, setProcessingStage] = useState<'idle' | 'uploading' | 'transcribing' | 'analyzing' | 'generating' | 'finalizing' | 'advising'>('idle');
  const [overallProgress, setOverallProgress] = useState(0);
  const [enableTranscription, setEnableTranscription] = useState(false);
  const [enablePlatformAdvisor, setEnablePlatformAdvisor] = useState(true);
  const [showVideoEditor, setShowVideoEditor] = useState(false);
  const [isSavingEdits, setIsSavingEdits] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, credits, deductCredits, refreshCredits, subscriptionData, loading: authLoading } = useAuth();
  const { addNotification } = useNotifications();

  // Stable preview URL – avoids re-creating an object URL on every render (which causes flickering)
  const previewVideoUrl = useMemo(() => {
    if (uploadedVideos.length === 0) return "";
    return URL.createObjectURL(uploadedVideos[0].file);
  }, [uploadedVideos]);

  // Revoke the preview URL when it changes
  useEffect(() => {
    return () => {
      if (previewVideoUrl) URL.revokeObjectURL(previewVideoUrl);
    };
  }, [previewVideoUrl]);

  useEffect(() => {
    return () => {
      if (renderedPreviewUrl) URL.revokeObjectURL(renderedPreviewUrl);
    };
  }, [renderedPreviewUrl]);

  // Resolve "Other" to the custom niche text for use in API calls
  const resolvedNiches = useMemo(() => 
    selectedNiches.map(n => n === "Other" && customNiche.trim() ? customNiche.trim() : n),
    [selectedNiches, customNiche]
  );

  const hasEditorEdits = editorClips.length > 0 || editorTextOverlays.length > 0 || editorAudioTracks.length > 0 || !!editorCropRegion;

  const createRenderedEditedAsset = useCallback(async (override?: {
    aspectRatio?: string;
    cropRegion?: CropRegion | null;
    clips?: any[];
    textOverlays?: any[];
    audioTracks?: any[];
  }) => {
    const videoFile = uploadedVideos[0]?.file;
    if (!videoFile) return null;

    const nextClips = override?.clips ?? editorClips;
    const nextTextOverlays = override?.textOverlays ?? editorTextOverlays;
    const nextAudioTracks = override?.audioTracks ?? editorAudioTracks;
    const nextCropRegion = override?.cropRegion ?? editorCropRegion;
    const nextAspectRatio = override?.aspectRatio ?? selectedAspectRatio;

    setIsRenderingEditedPreview(true);
    const renderedBlob = await renderEditedVideo({
      sourceFile: videoFile,
      aspectRatio: nextAspectRatio,
      cropRegion: nextCropRegion,
      clips: nextClips,
      textOverlays: nextTextOverlays,
      audioTracks: nextAudioTracks,
    });

    const baseName = videoFile.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "_");
    const file = new File([renderedBlob], `${baseName}-edited.webm`, { type: renderedBlob.type || "video/webm" });
    const url = URL.createObjectURL(file);

    setRenderedEditedFile(file);
    setRenderedPreviewUrl(url);
    setIsRenderingEditedPreview(false);
    return file;
  }, [uploadedVideos, editorClips, editorTextOverlays, editorAudioTracks, editorCropRegion, selectedAspectRatio]);


  const isFreeUser = isFreeTier(subscriptionData?.product_id);
  const isEnterprise = isEnterpriseTier(subscriptionData?.product_id);
  const maxDescriptionChars = isEnterprise ? 1000 : 500;
  const effectiveVideoLimit = useMemo(
    () => getVideoLimitForUser({ productId: subscriptionData?.product_id, userId: user?.id }),
    [subscriptionData?.product_id, user?.id],
  );

  // Check video storage limit on page load - redirect if at limit
  useEffect(() => {
    const checkVideoStorageLimit = async () => {
      if (!user?.id || authLoading) return;

      try {
        const { count: videoCount, error: countError } = await supabase
          .from('processed_videos')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id);

        if (countError) {
          console.error('Error checking video count:', countError);
          return;
        }

        setShowPaywall(videoCount !== null && videoCount >= effectiveVideoLimit);
        if (videoCount !== null && videoCount >= effectiveVideoLimit) {
          setPaywallReason('storage');
        }
      } catch (error) {
        console.error('Error checking video limit:', error);
      }
    };

    checkVideoStorageLimit();
  }, [user?.id, authLoading, effectiveVideoLimit]);

  // Ensure credits are up-to-date on this page (prevents a silent disabled state)
  useEffect(() => {
    if (!user?.id) return;
    refreshCredits();
  }, [user?.id, refreshCredits]);

  const handleFileUpload = useCallback((files: FileList) => {
    // Check if a video is already uploaded
    if (uploadedVideos.length > 0) {
      toast({
        title: "Video Already Uploaded",
        description: "Only one video is allowed per clip generation. Remove the current video to upload a new one.",
        variant: "destructive",
      });
      return;
    }

    // Only allow one video at a time
    if (files.length > 1) {
      toast({
        title: "One Video Only",
        description: "Please upload only one video at a time.",
        variant: "destructive",
      });
      return;
    }

    const validFiles: VideoFile[] = [];
    const maxSize = 1024 * 1024 * 1024; // 1GB
    const allowedTypes = ['video/mp4', 'video/mov', 'video/quicktime', 'video/avi', 'video/webm'];

    Array.from(files).forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Invalid File Type",
          description: `${file.name} is not a supported video format. Use MP4, MOV, AVI, or WebM.`,
          variant: "destructive",
        });
        return;
      }

      if (file.size > maxSize) {
        toast({
          title: "File Too Large",
          description: `${file.name} is ${formatFileSize(file.size)}. Maximum file size is 1GB.`,
          variant: "destructive",
        });
        return;
      }

      // Get video duration
      const video = document.createElement('video');
      video.preload = 'metadata';
      
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        const duration = Math.round(video.duration);
        
        // Update the video file with duration
        setUploadedVideos(prev => 
          prev.map(v => v.id === fileId ? { ...v, duration } : v)
        );
      };
      
      const fileId = Math.random().toString(36).substr(2, 9);
      video.src = URL.createObjectURL(file);

      validFiles.push({
        file,
        id: fileId,
        name: file.name,
        size: file.size,
      });
    });

    if (validFiles.length > 0) {
      setUploadedVideos(validFiles);
      setEditorCropRegion(null);
      setEditorClips([]);
      setEditorTextOverlays([]);
      setEditorAudioTracks([]);
      setRenderedEditedFile(null);
      setRenderedPreviewUrl("");
      
      toast({
        title: "Video Uploaded!",
        description: "Successfully uploaded your video",
      });
    }
  }, [toast, uploadedVideos.length]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileUpload(e.dataTransfer.files);
  }, [handleFileUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeVideo = (id: string) => {
    setUploadedVideos(prev => prev.filter(video => video.id !== id));
    setEditorCropRegion(null);
    setEditorClips([]);
    setEditorTextOverlays([]);
    setEditorAudioTracks([]);
    setRenderedEditedFile(null);
    setRenderedPreviewUrl("");
  };


  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getBaseCredits = () => {
    // Calculate based on trimmed video duration
    let credits = 0;
    
    // Calculate actual duration (trimmed)
    const parseTime = (time: string): number => {
      if (!time) return 0;
      const parts = time.split(':').map(p => parseInt(p) || 0);
      if (parts.length === 2) {
        return parts[0] * 60 + parts[1];
      }
      return 0;
    };

    const videoDuration = uploadedVideos[0]?.duration || 0;
    const startSeconds = parseTime(trimStart);
    const endSeconds = trimEnd ? parseTime(trimEnd) : videoDuration;
    const trimmedDuration = endSeconds - startSeconds;
    
    // Base credits based on trimmed duration
    if (trimmedDuration <= 30) {
      credits = 2; // 15-30s clips
    } else if (trimmedDuration <= 60) {
      credits = 4; // 30-60s clips
    } else if (trimmedDuration <= 90) {
      credits = 6; // 60-90s clips
    } else {
      credits = 10; // 90+ clips
    }
    
    return credits;
  };

  const getCreditsRequired = () => {
    const baseCredits = getBaseCredits();
    const transcriptionCredits = enableTranscription ? 5 : 0;
    return baseCredits + transcriptionCredits;
  };

  const handleGenerateClip = async () => {
    const creditsRequired = getCreditsRequired();
    
    // Show paywall if insufficient credits
    if (credits < creditsRequired) {
      setPaywallReason('credits');
      setShowPaywall(true);
      return;
    }

    // Check video storage limit before processing
    try {
      const { count: videoCount, error: countError } = await supabase
        .from('processed_videos')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.id);

      if (countError) {
        console.error('Error checking video count:', countError);
        toast({
          title: "Error",
          description: "Failed to check video storage limit.",
          variant: "destructive",
        });
        return;
      }

      if (videoCount !== null && videoCount >= effectiveVideoLimit) {
        setPaywallReason('storage');
        setShowPaywall(true);
        return;
      }
    } catch (error) {
      console.error('Error checking video limit:', error);
      toast({
        title: "Error",
        description: "Failed to verify storage limit.",
        variant: "destructive",
      });
      return;
    }

    if (uploadedVideos.length === 0) {
      toast({
        title: "No Videos Uploaded",
        description: "Please upload at least one video to generate a clip.",
        variant: "destructive",
      });
      return;
    }

    if (selectedNiches.length === 0) {
      toast({
        title: "Select at Least One Niche",
        description: "Please select at least one niche for your video content.",
        variant: "destructive",
      });
      return;
    }

    // Validate trim times
    if (trimStart || trimEnd) {
      const parseTime = (time: string): number => {
        if (!time) return 0;
        const parts = time.split(':').map(p => parseInt(p) || 0);
        if (parts.length === 2) {
          return parts[0] * 60 + parts[1];
        }
        return 0;
      };

      const videoDuration = uploadedVideos[0].duration || 0;
      const startSeconds = parseTime(trimStart);
      const endSeconds = trimEnd ? parseTime(trimEnd) : videoDuration;

      // Validate start < end
      if (startSeconds >= endSeconds) {
        toast({
          title: "Invalid Trim Times",
          description: "Start time must be before end time.",
          variant: "destructive",
        });
        return;
      }

      // Validate times are within video duration
      if (startSeconds > videoDuration || endSeconds > videoDuration) {
        toast({
          title: "Trim Time Out of Range",
          description: `Trim times must be within video duration (${Math.floor(videoDuration / 60)}:${(videoDuration % 60).toString().padStart(2, '0')}).`,
          variant: "destructive",
        });
        return;
      }

      // Validate start is not negative
      if (startSeconds < 0 || endSeconds < 0) {
        toast({
          title: "Invalid Trim Times",
          description: "Trim times cannot be negative.",
          variant: "destructive",
        });
        return;
      }
    }

    setIsGenerating(true);
    setUploadProgress(0);
    setProcessingStage('uploading');
    setOverallProgress(0);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Upload video to Supabase Storage first
      const videoFile = uploadedVideos[0].file;
      // Sanitize filename: replace spaces and special characters with underscores
      const sanitizedName = videoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `${user.id}/${Date.now()}-${sanitizedName}`;
      
      toast({
        title: "Uploading Video",
        description: "Please wait while we upload your video...",
      });

      // Resumable upload with progress + retries (fixes "stuck" uploads)
      await uploadResumableToSupabase({
        file: videoFile,
        bucket: 'video-uploads',
        objectPath: fileName,
        onProgress: (progress) => {
          setUploadProgress(progress);
          // Upload is 0-40% of overall progress
          setOverallProgress(Math.round(progress * 0.4));
        },
      });

      let transcriptionText = '';
      
      // Transcribe video if enabled
      if (enableTranscription) {
        setProcessingStage('transcribing');
        setOverallProgress(45);
        
        toast({
          title: "Transcribing Video",
          description: "Extracting and analyzing speech...",
        });

        try {
          const transcribeResponse = await supabase.functions.invoke('transcribe-video', {
            body: { videoPath: fileName }
          });

          if (transcribeResponse.error) {
            console.error('Transcription error:', transcribeResponse.error);
            toast({
              title: "Transcription Warning",
              description: "Could not transcribe audio, continuing without transcription.",
              variant: "destructive",
            });
          } else if (transcribeResponse.data?.text) {
            transcriptionText = transcribeResponse.data.text;
            console.log('Transcription completed:', transcriptionText.substring(0, 100) + '...');
          }
        } catch (transcribeError) {
          console.error('Transcription failed:', transcribeError);
        }
        
        setOverallProgress(55);
      }

      setProcessingStage('analyzing');
      setOverallProgress(enableTranscription ? 60 : 45);
      
      toast({
        title: "Processing Video",
        description: "Analyzing your content...",
      });

      // Calculate actual duration for description
      let actualDuration = uploadedVideos[0].duration || 0;
      if (trimStart || trimEnd) {
        const parseTime = (time: string): number => {
          if (!time) return 0;
          const parts = time.split(':').map(p => parseInt(p) || 0);
          if (parts.length === 2) {
            return parts[0] * 60 + parts[1];
          }
          return 0;
        };
        const startSeconds = parseTime(trimStart);
        const endSeconds = trimEnd ? parseTime(trimEnd) : actualDuration;
        actualDuration = endSeconds - startSeconds;
      }
      
      const description = `Generated ${Math.round(actualDuration)}s ${resolvedNiches.join(', ')} clip${enableTranscription ? ' with transcription' : ''}`;
      const success = await deductCredits(creditsRequired, description);
      if (!success) {
        // Clean up uploaded file
        await supabase.storage.from('video-uploads').remove([fileName]);
        toast({
          title: "Insufficient Credits",
          description: "Please add more credits to generate clips.",
          variant: "destructive",
        });
        return;
      }

      setProcessingStage('generating');
      setOverallProgress(enableTranscription ? 70 : 55);
      
      toast({
        title: "Processing Video",
        description: "Generating your viral clip...",
      });

      // Call the video processing edge function with storage path
      // Build editor edits payload (serializable subset — omit blobs/urls from audio)
      const editorEdits = {
        clips: editorClips.map(c => ({ id: c.id, startTime: c.startTime, endTime: c.endTime, timelineStart: c.timelineStart, timelineEnd: c.timelineEnd, volume: c.volume })),
        cropRegion: editorCropRegion || undefined,
        textOverlays: editorTextOverlays.map(t => ({ text: t.text, fontFamily: t.fontFamily, fontSize: t.fontSize, color: t.color, bold: t.bold, italic: t.italic, x: t.x, y: t.y, scale: t.scale })),
        audioTracks: editorAudioTracks.map(t => ({ name: t.name, duration: t.duration, volume: t.volume, timelineStart: t.timelineStart, trimStart: t.trimStart, trimEnd: t.trimEnd, lane: t.lane })),
      };

      let renderedVideoPath: string | undefined;

      if (hasEditorEdits) {
        const editedFile = renderedEditedFile ?? await createRenderedEditedAsset();

        if (editedFile) {
          const editedPath = `${user.id}/${Date.now()}-${editedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          await uploadResumableToSupabase({
            file: editedFile,
            bucket: 'video-uploads',
            objectPath: editedPath,
          });
          renderedVideoPath = editedPath;
        }
      }

      const response = await supabase.functions.invoke('process-video', {
        body: {
          videoPath: fileName,
          renderedVideoPath,
          fileName: videoFile.name,
          niche: resolvedNiches.join(', '),
          platform: selectedPlatforms.join(', ') || 'General',
          aspectRatio: renderedVideoPath ? undefined : selectedAspectRatio,
          targetAudience: targetAudience,
          videoDescription: videoDescription,
          transcriptionText: transcriptionText || undefined,
          includeSubtitles: false,
          trimStart: renderedVideoPath ? undefined : trimStart || undefined,
          trimEnd: renderedVideoPath ? undefined : trimEnd || undefined,
          userId: user.id,
          subscriptionTier: isFreeUser 
            ? 'free' 
            : (isEnterprise ? 'enterprise' : 'starter'),
          editorEdits: (editorTextOverlays.length > 0 || editorAudioTracks.length > 0 || editorClips.length > 1 || editorCropRegion) ? editorEdits : undefined,
        }
      });

      if (response.error) {
        throw new Error(response.error.message || 'Processing failed');
      }

      setProcessingStage('finalizing');
      setOverallProgress(85);

      const result = response.data;
      
      // Run Platform Advisor if enabled
      let platformAdvice = null;
      if (enablePlatformAdvisor) {
        setProcessingStage('advising');
        setOverallProgress(92);
        
        toast({
          title: "Analyzing Distribution Strategy",
          description: "Getting platform recommendations...",
        });

        try {
          const advisorResponse = await supabase.functions.invoke('platform-advisor', {
            body: { 
              transcription: transcriptionText || undefined,
              description: videoDescription || undefined,
              niche: resolvedNiches.join(', '),
              fileName: videoFile.name
            }
          });

          if (!advisorResponse.error && advisorResponse.data) {
            platformAdvice = advisorResponse.data;
          }
        } catch (advisorError) {
          console.error('Platform advisor error:', advisorError);
          // Non-blocking - continue without advice
        }
      }

      setOverallProgress(100);
      
      // Show success notification with link to video
      addNotification({
        title: "Video Generated Successfully! 🎉",
        message: `Your video has been processed and is ready! Click to view.`,
        type: "success",
        videoId: result.videoId,
        link: "/video-result"
      });

      toast({
        title: "Video Processing Complete!",
        description: "Redirecting to your video...",
      });

      // Redirect to results page after a short delay
      // Build editor edits for result page
      const editsForResult = {
        textOverlays: editorTextOverlays,
        audioTracks: editorAudioTracks.map(t => ({ name: t.name, volume: t.volume, timelineStart: t.timelineStart })),
        clips: editorClips,
        cropRegion: editorCropRegion,
      };

      setTimeout(() => {
        navigate("/video-result", { state: { result: { ...result, userId: user.id, platformAdvice, editorEdits: editsForResult } } });
      }, 1000);

      // Display results to user
      console.log('Processing results:', result);
      
      // In a real implementation, you would show the processed video
      // For now, we'll show the analysis results
      if (result.analysis) {
        toast({
          title: "Content Analysis Complete",
          description: `Found ${result.analysis.highlights?.length || 0} key segments. Title: ${result.analysis.title || 'Generated'}`,
        });
      }

    } catch (error: any) {
      console.error('Video processing error:', error);
      const errorMsg = error?.message || 'Unknown error';
      
      // Handle timeout errors specifically
      if (errorMsg.includes('FunctionsRelayError') || errorMsg.includes('timeout') || errorMsg.includes('timed out')) {
        toast({
          title: "Processing in Background",
          description: "Your video is still being processed. Check your dashboard in a few minutes.",
        });
        
        addNotification({
          title: "Video Processing",
          message: "Your video is being processed in the background. Check your dashboard shortly for the result.",
          type: "info"
        });
      } else {
        toast({
          title: "Processing Failed",
          description: errorMsg,
          variant: "destructive",
        });
      }
    } finally {
      setIsGenerating(false);
      setProcessingStage('idle');
      setOverallProgress(0);
      await refreshCredits();
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-6xl mx-auto px-6 pt-28 pb-16">
          {/* Video Upload Section - Full Width */}
          <Card className="p-6 mb-6">
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                isDragging 
                  ? 'border-primary bg-primary/5' 
                  : 'border-border hover:border-primary/50 hover:bg-muted/30'
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <Video className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg font-medium mb-2">Drop your video here</p>
              <p className="text-sm text-muted-foreground mb-4">
                Support MP4, MOV, AVI, WebM • Max 1GB
              </p>
              <Button 
                variant="outline" 
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-4 h-4 mr-2" />
                Choose File
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/mov,video/quicktime,video/avi,video/webm"
                onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                className="hidden"
              />
            </div>

            {/* Uploaded Videos */}
            {uploadedVideos.length > 0 && (
              <>
                <div className="mt-4 space-y-2">
                  {uploadedVideos.map((video) => (
                    <div key={video.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border">
                      <div className="flex items-center gap-3">
                        <Video className="w-4 h-4 text-primary" />
                        <div>
                          <p className="text-sm font-medium">{video.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatFileSize(video.size)}
                            {video.duration && ` • ${Math.floor(video.duration / 60)}:${String(video.duration % 60).padStart(2, '0')}`}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeVideo(video.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Video Preview */}
                <div className="mt-4">
                  <p className="text-xs text-muted-foreground mb-2 text-center">
                    Preview
                    {editorClips.length > 1 && (
                      <span className="ml-1 text-primary">
                        ({editorClips.length} clips • {Math.round(editorClips.reduce((sum: number, c: any) => sum + (c.endTime - c.startTime), 0))}s total)
                      </span>
                    )}
                  </p>
                  <div className="relative mx-auto overflow-hidden rounded-lg border border-border bg-black"
                    style={{
                      maxWidth: selectedAspectRatio === '9:16' ? '200px' : selectedAspectRatio === '1:1' ? '280px' : '400px',
                      aspectRatio: selectedAspectRatio === '9:16' ? '9/16' : selectedAspectRatio === '1:1' ? '1/1' : '16/9',
                    }}
                  >
                    <video
                      src={renderedPreviewUrl || previewVideoUrl}
                      className="absolute inset-0 w-full h-full"
                      style={
                        renderedPreviewUrl
                          ? { objectFit: 'cover' as const }
                          : editorCropRegion
                          ? {
                              width: `${100 / editorCropRegion.width}%`,
                              height: `${100 / editorCropRegion.height}%`,
                              left: `${(-editorCropRegion.x / editorCropRegion.width) * 100}%`,
                              top: `${(-editorCropRegion.y / editorCropRegion.height) * 100}%`,
                              objectFit: 'cover' as const,
                            }
                          : { objectFit: 'cover' as const }
                      }
                      muted
                      playsInline
                      controls
                    />
                    {!renderedPreviewUrl && editorTextOverlays.map((overlay: any) => (
                      <div
                        key={overlay.id}
                        className="absolute pointer-events-none select-none"
                        style={{
                          left: `${(overlay.x ?? 0.5) * 100}%`,
                          top: `${(overlay.y ?? 0.1) * 100}%`,
                          transform: 'translate(-50%, -50%)',
                          fontFamily: overlay.fontFamily || 'Inter',
                          fontSize: `${Math.max(8, (overlay.fontSize || 32) * (overlay.scale || 1) * 0.35)}px`,
                          color: overlay.color || '#FFFFFF',
                          fontWeight: overlay.bold ? 'bold' : 'normal',
                          fontStyle: overlay.italic ? 'italic' : 'normal',
                          textShadow: '1px 1px 2px rgba(0,0,0,0.7)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {overlay.text}
                      </div>
                    ))}
                  </div>
                  {isRenderingEditedPreview && (
                    <p className="mt-2 text-center text-xs text-muted-foreground">Saving edited preview…</p>
                  )}
                  {(trimStart && trimEnd) || editorTextOverlays.length > 0 || editorAudioTracks.length > 0 || editorClips.length > 1 ? (
                    <div className="flex flex-wrap justify-center gap-1 mt-1">
                      {trimStart && trimEnd && (
                        <Badge variant="outline" className="text-[10px]">Trimmed: {trimStart} – {trimEnd}</Badge>
                      )}
                      {editorTextOverlays.length > 0 && (
                        <Badge variant="outline" className="text-[10px]">{editorTextOverlays.length} text overlay(s)</Badge>
                      )}
                      {editorAudioTracks.length > 0 && (
                        <Badge variant="outline" className="text-[10px]">{editorAudioTracks.length} audio track(s)</Badge>
                      )}
                      {editorClips.length > 1 && (
                        <Badge variant="outline" className="text-[10px]">{editorClips.length} clips</Badge>
                      )}
                    </div>
                  ) : null}
                </div>

                {/* Edit Video Button */}
                <div className="mt-4 flex justify-center">
                  <Button
                    onClick={() => setShowVideoEditor(true)}
                    disabled={isSavingEdits}
                    className="bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-700 hover:to-purple-600 text-white font-semibold px-6 py-2 shadow-lg shadow-purple-500/30 transition-all hover:scale-105 disabled:opacity-80 disabled:cursor-not-allowed"
                  >
                    {isSavingEdits ? (
                      <>
                        <svg className="animate-spin w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Saving changes...
                      </>
                    ) : (
                      <>
                        <Pencil className="w-4 h-4 mr-2" />
                        Edit Video
                        <Badge className="ml-2 bg-emerald-500 text-white border-0 text-[10px] px-1.5 py-0 leading-4">
                          Beta
                        </Badge>
                      </>
                    )}
                  </Button>
                </div>

              </>
            )}
          </Card>

          {/* Video Editor Overlay */}
          {showVideoEditor && uploadedVideos.length > 0 && (
            <VideoEditor
              videoFile={uploadedVideos[0].file}
              onClose={() => setShowVideoEditor(false)}
              onApply={async (data) => {
                setTrimStart(data.trimStart);
                setTrimEnd(data.trimEnd);
                setSelectedAspectRatio(data.aspectRatio);
                setEditorCropRegion(data.cropRegion);
                setEditorClips(data.clips);
                setEditorTextOverlays(data.textOverlays);
                setEditorAudioTracks(data.audioTracks);
                setShowVideoEditor(false);
                setIsSavingEdits(true);

                try {
                  await createRenderedEditedAsset({
                    aspectRatio: data.aspectRatio,
                    cropRegion: data.cropRegion,
                    clips: data.clips,
                    textOverlays: data.textOverlays,
                    audioTracks: data.audioTracks,
                  });

                  const extras: string[] = [];
                  if (data.textOverlays.length > 0) extras.push(`${data.textOverlays.length} text overlay(s)`);
                  if (data.audioTracks.length > 0) extras.push(`${data.audioTracks.length} audio track(s)`);
                  toast({
                    title: "Edits Saved",
                    description: `Preview updated with your saved edits${extras.length ? ` • ${extras.join(', ')}` : ''}`,
                  });
                } catch (error) {
                  console.error('Failed to render edited preview:', error);
                  toast({
                    title: "Preview Save Failed",
                    description: "Your edit state was kept, but the rendered preview could not be refreshed.",
                    variant: "destructive",
                  });
                } finally {
                  setIsSavingEdits(false);
                }
              }}
              initialTrimStart={trimStart}
              initialTrimEnd={trimEnd}
              initialAspectRatio={selectedAspectRatio}
              initialCropRegion={editorCropRegion ?? undefined}
              initialClips={editorClips}
              initialTextOverlays={editorTextOverlays}
              initialAudioTracks={editorAudioTracks}
            />
          )}

          {/* Bulk Upload CTA - Premium Feature */}
          <Card className="p-4 mb-6 bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border-primary/30 hover:border-primary/50 transition-all group">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/30 blur-lg rounded-full animate-pulse" />
                  <div className="relative p-3 rounded-xl bg-gradient-to-br from-primary to-purple-600 shadow-lg shadow-primary/30">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">Need to process multiple videos?</h3>
                    <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 text-xs">
                      <Crown className="w-3 h-3 mr-1" />
                      PRO
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Upload 3-15 videos and generate captions, hashtags & titles in bulk
                  </p>
                </div>
              </div>
              <Button 
                onClick={() => navigate("/bulk-upload")}
                className="bg-gradient-to-r from-primary via-purple-500 to-pink-500 hover:from-primary/90 hover:via-purple-500/90 hover:to-pink-500/90 shadow-lg shadow-primary/30 transition-all hover:scale-105 group-hover:shadow-primary/50"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Try Bulk Upload
              </Button>
            </div>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Niche Selection */}
              <Card className="p-6">
                <h2 className="text-lg font-semibold mb-2">Select Your Niches</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Select up to 3 niches for better AI-generated captions and hashtags
                </p>
                
                <div className="grid grid-cols-2 gap-2">
                  {niches.map((niche) => {
                    const isSelected = selectedNiches.includes(niche);
                    const isDisabled = !isSelected && selectedNiches.length >= 3;
                    return (
                      <Button
                        key={niche}
                        variant={isSelected ? "default" : "outline"}
                        disabled={isDisabled}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedNiches(selectedNiches.filter(n => n !== niche));
                            if (niche === "Other") setCustomNiche("");
                          } else if (selectedNiches.length < 3) {
                            setSelectedNiches([...selectedNiches, niche]);
                          } else {
                            toast({
                              title: "Maximum Niches Selected",
                              description: "You can select up to 3 niches. Remove one to select another.",
                              variant: "destructive",
                            });
                          }
                        }}
                        className="justify-start h-10 text-sm"
                        size="sm"
                      >
                        {niche}
                      </Button>
                    );
                  })}
                </div>
                
                {selectedNiches.includes("Other") && (
                  <div className="mt-3">
                    <Input
                      placeholder="Enter your custom niche..."
                      value={customNiche}
                      onChange={(e) => setCustomNiche(e.target.value)}
                      maxLength={50}
                      className="w-full"
                    />
                  </div>
                )}
              </Card>

              {/* Video Settings */}
              <Card className="p-6">
                <h2 className="text-lg font-semibold mb-4">Video Settings</h2>
                
                {/* Platform Selection */}
                <div className="mb-6">
                  <Label className="text-sm font-medium mb-3 block">Platforms (Select multiple)</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {platforms.map((platform) => {
                      const IconComponent = platform.icon;
                      const isSelected = selectedPlatforms.includes(platform.id);
                      return (
                        <Button
                          key={platform.id}
                          variant={isSelected ? "default" : "outline"}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedPlatforms(selectedPlatforms.filter(p => p !== platform.id));
                            } else {
                              setSelectedPlatforms([...selectedPlatforms, platform.id]);
                            }
                          }}
                          className="h-16 p-2 flex flex-col items-center gap-1"
                          size="sm"
                        >
                          <IconComponent className="w-5 h-5" />
                          <span className="text-xs">{platform.name}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>

                {/* Target Audience */}
                <div className="mb-6">
                  <Label className="text-sm font-medium mb-3 block">Target Audience</Label>
                  <Textarea
                    placeholder="e.g. outdoor lover"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="min-h-[80px] mb-3"
                  />
                  <div className="flex flex-wrap gap-2">
                    {audienceTags.slice(0, 4).map((tag) => (
                      <Badge 
                        key={tag}
                        variant="outline"
                        className="cursor-pointer hover:bg-primary/10 text-xs"
                        onClick={() => {
                          const current = targetAudience;
                          const newValue = current ? `${current}, ${tag}` : tag;
                          setTargetAudience(newValue);
                        }}
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Describe Your Video */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">
                    Describe Your Video
                    {isEnterprise && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        <Crown className="w-3 h-3 mr-1" />
                        1000 chars
                      </Badge>
                    )}
                  </Label>
                  <Textarea
                    placeholder="Brief description of your video content"
                    value={videoDescription}
                    onChange={(e) => setVideoDescription(e.target.value.slice(0, maxDescriptionChars))}
                    maxLength={maxDescriptionChars}
                    className="mb-1 min-h-[80px]"
                  />
                  <p className="text-xs text-muted-foreground">
                    {videoDescription.length}/{maxDescriptionChars} characters
                  </p>
                </div>
              </Card>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Transcription Toggle */}
              <Card className={`p-6 ${isFreeUser ? 'opacity-75 border-dashed' : ''}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-primary" />
                    <div>
                      <h3 className="font-semibold">Transcribe & Analyze</h3>
                      <p className="text-sm text-muted-foreground">
                        AI analyzes speech for better captions
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {isFreeUser ? (
                      <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                        <Crown className="w-3 h-3 mr-1" />
                        Paid Only
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">+5 credits</Badge>
                    )}
                    <Switch
                      checked={enableTranscription}
                      onCheckedChange={setEnableTranscription}
                      disabled={isFreeUser}
                    />
                  </div>
                </div>
                {isFreeUser ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-3 bg-amber-50 dark:bg-amber-950/50 p-3 rounded-lg">
                    <span className="font-medium">🔒 Upgrade to unlock:</span> Transcribe & Analyze is available on Pro ($9.99/mo) and above. This feature generates better captions by analyzing your video's speech.
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground mt-3 bg-muted/50 p-3 rounded-lg">
                    <span className="font-medium text-primary">Pro tip:</span> Only use Transcribe & Analyze if you want the hashtags, titles, and captions to be based on what was specifically said in the video. Otherwise, describe the video in words.
                  </p>
                )}
              </Card>

              {/* Credit Cost Breakdown */}
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Coins className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold">Credit Cost Breakdown</h3>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Base generation:</span>
                    <span>{getBaseCredits()} credits</span>
                  </div>
                  {enableTranscription && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Transcription analysis:</span>
                      <span>5 credits</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="font-medium">Total Required:</span>
                    <span className="text-primary font-semibold">{getCreditsRequired()} credits</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">After generation:</span>
                    <span className={`font-semibold ${credits - getCreditsRequired() >= 0 ? 'text-green-500' : 'text-destructive'}`}>
                      {credits - getCreditsRequired()} credits
                    </span>
                  </div>
                </div>
              </Card>

              {/* Platform & Audience Advisor Toggle */}
              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Target className="w-5 h-5 text-primary" />
                    <div>
                      <h3 className="font-semibold flex items-center gap-2">
                        Platform & Audience Advisor
                        <Badge variant="outline" className="text-xs border-primary/50 bg-primary/5">
                          <Sparkles className="w-3 h-3 mr-1" />
                          AI
                        </Badge>
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Get AI recommendations for where to post on social media and info about your target audience
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={enablePlatformAdvisor}
                    onCheckedChange={setEnablePlatformAdvisor}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-3 bg-muted/50 p-3 rounded-lg">
                  When enabled, AI will analyze your content during generation and recommend the best platforms & target audience.
                </p>
              </Card>

              {/* Generate Button */}
              <Button 
                className="w-full h-12" 
                size="lg"
                // Don't silently disable for low credits; let the click show the paywall dialog.
                disabled={selectedNiches.length === 0 || uploadedVideos.length === 0 || isGenerating || authLoading || isSavingEdits}
                onClick={handleGenerateClip}
              >
                {isGenerating ? (
                  <>
                    <div className="w-5 h-5 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    Generate Viral Clip ({getCreditsRequired()} credits)
                  </>
                )}
              </Button>
              
              {(selectedNiches.length === 0 || uploadedVideos.length === 0) && (
                <p className="text-xs text-muted-foreground text-center -mt-4">
                  Upload a video and select at least one niche to continue
                </p>
              )}
              
              {/* Loading indicator when generating */}
              {isGenerating && (
                <Card className="p-4 bg-primary/5 border-primary/20">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
                      <p className="font-medium text-primary">Creating Your Viral Clip</p>
                    </div>
                    <span className="text-xl font-bold text-primary">{overallProgress}%</span>
                  </div>
                  
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden mb-4">
                    <div
                      className="bg-primary h-full transition-all duration-500 ease-out rounded-full"
                      style={{ width: `${overallProgress}%` }}
                    />
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className={`flex items-center gap-3 p-2 rounded-md ${processingStage === 'uploading' ? 'bg-primary/20' : overallProgress >= 40 ? 'text-muted-foreground' : 'text-muted-foreground/50'}`}>
                      {processingStage === 'uploading' ? (
                        <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                      ) : overallProgress >= 40 ? (
                        <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs">✓</div>
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30"></div>
                      )}
                      <span>Uploading video{processingStage === 'uploading' && uploadProgress > 0 ? ` (${uploadProgress}%)` : ''}</span>
                    </div>
                    
                    {enableTranscription && (
                      <div className={`flex items-center gap-3 p-2 rounded-md ${processingStage === 'transcribing' ? 'bg-primary/20' : overallProgress >= 55 ? 'text-muted-foreground' : 'text-muted-foreground/50'}`}>
                        {processingStage === 'transcribing' ? (
                          <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                        ) : overallProgress >= 55 ? (
                          <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs">✓</div>
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30"></div>
                        )}
                        <span>Transcribing speech</span>
                      </div>
                    )}
                    
                    <div className={`flex items-center gap-3 p-2 rounded-md ${processingStage === 'analyzing' ? 'bg-primary/20' : overallProgress >= (enableTranscription ? 70 : 55) ? 'text-muted-foreground' : 'text-muted-foreground/50'}`}>
                      {processingStage === 'analyzing' ? (
                        <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                      ) : overallProgress >= (enableTranscription ? 70 : 55) ? (
                        <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs">✓</div>
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30"></div>
                      )}
                      <span>Analyzing content</span>
                    </div>
                    
                    <div className={`flex items-center gap-3 p-2 rounded-md ${processingStage === 'generating' ? 'bg-primary/20' : overallProgress >= 85 ? 'text-muted-foreground' : 'text-muted-foreground/50'}`}>
                      {processingStage === 'generating' ? (
                        <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                      ) : overallProgress >= 85 ? (
                        <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs">✓</div>
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30"></div>
                      )}
                      <span>Generating captions & hashtags</span>
                    </div>
                    
                    {enablePlatformAdvisor && (
                      <div className={`flex items-center gap-3 p-2 rounded-md ${processingStage === 'advising' ? 'bg-primary/20' : overallProgress >= 95 ? 'text-muted-foreground' : 'text-muted-foreground/50'}`}>
                        {processingStage === 'advising' ? (
                          <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                        ) : overallProgress >= 95 ? (
                          <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs">✓</div>
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30"></div>
                        )}
                        <span>Analyzing platform strategy</span>
                      </div>
                    )}
                    
                    <div className={`flex items-center gap-3 p-2 rounded-md ${processingStage === 'finalizing' ? 'bg-primary/20' : overallProgress >= 100 ? 'text-muted-foreground' : 'text-muted-foreground/50'}`}>
                      {processingStage === 'finalizing' ? (
                        <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                      ) : overallProgress >= 100 ? (
                        <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs">✓</div>
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30"></div>
                      )}
                      <span>Finalizing clip</span>
                    </div>
                  </div>
                </Card>
              )}

              {/* Pro Tips */}
              <Card className="p-6">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  💡 Pro Tips
                </h3>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li>• Upload high-quality source material for best results</li>
                  <li>• Shorter clips (15-60s) perform better on social media</li>
                  <li>• Use trimming to extract the most engaging moments</li>
                </ul>
              </Card>

              {/* Credit System */}
              <Card className="p-6">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Coins className="w-4 h-4" />
                  Credit System
                </h3>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li>• 0-30s clips: 2 credits</li>
                  <li>• 30-60s clips: 4 credits</li>
                  <li>• 60-90s clips: 6 credits</li>
                  <li>• 90+ clips: 10 credits</li>
                  <li className="pt-2 border-t">• Free: {CREDIT_LIMITS.FREE} credits/month</li>
                  <li>• Pro: {CREDIT_LIMITS.PRO} credits/month</li>
                  <li>• Enterprise: Unlimited credits/month</li>
                </ul>
              </Card>
            </div>
          </div>

          {/* Paywall Dialog */}
          <AlertDialog open={showPaywall} onOpenChange={setShowPaywall}>
            <AlertDialogContent className="max-w-md">
              <AlertDialogHeader>
                <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-primary/20 rounded-full">
                  {paywallReason === 'credits' ? (
                    <span className="text-3xl">😬</span>
                  ) : (
                    <Crown className="w-8 h-8 text-primary" />
                  )}
                </div>
                <AlertDialogTitle className="text-center text-xl">
                  {paywallReason === 'storage' 
                    ? 'Storage Limit Reached' 
                    : `You've used all ${CREDIT_LIMITS.FREE_FIRST_MONTH} credits`}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-center text-base">
                  {paywallReason === 'storage' 
                    ? `You've reached your video storage limit. Delete videos from your dashboard or upgrade your plan to store more videos.`
                    : `Upgrade to keep generating viral content!`
                  }
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="flex flex-col gap-2 sm:flex-col">
                {paywallReason === 'credits' ? (
                  <>
                    <AlertDialogAction 
                      onClick={() => {
                        setShowPaywall(false);
                        navigate("/pricing");
                      }}
                      className="w-full bg-primary hover:bg-primary/90"
                    >
                      💎 Pro - $9.99/mo (100 credits)
                    </AlertDialogAction>
                    <AlertDialogAction 
                      onClick={() => {
                        setShowPaywall(false);
                        navigate("/pricing");
                      }}
                      className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    >
                      🚀 Premium - $19.99/mo (300 credits)
                    </AlertDialogAction>
                    <AlertDialogCancel className="w-full mt-0">
                      Cancel
                    </AlertDialogCancel>
                  </>
                ) : (
                  <>
                    <AlertDialogAction 
                      onClick={() => {
                        setShowPaywall(false);
                        navigate("/dashboard");
                      }}
                      className="w-full"
                    >
                      Go to Dashboard
                    </AlertDialogAction>
                    <AlertDialogCancel className="w-full mt-0">
                      Cancel
                    </AlertDialogCancel>
                  </>
                )}
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default CreateVideo;