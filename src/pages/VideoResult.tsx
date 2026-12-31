import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Navigation } from "@/components/Navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Download, ArrowLeft, Copy, CheckCircle2, Video, Sparkles, Loader2, Scissors, FileText, Target, Users, Lightbulb, TrendingUp, Clock, Youtube, Instagram, Linkedin } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { VideoTrimmer } from "@/components/VideoTrimmer";
import { AudioSuggestions } from "@/components/AudioSuggestions";

const VideoResult = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [isCreatingClip, setIsCreatingClip] = useState(false);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [videoData, setVideoData] = useState<any>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [trimStart, setTrimStart] = useState<string>("0:00");
  const [trimEnd, setTrimEnd] = useState<string | null>(null);
  const [showProcessor, setShowProcessor] = useState(false);
  const [originalVideoUrl, setOriginalVideoUrl] = useState<string>("");
  
  const result = location.state?.result;
  const videoId = location.state?.videoId;
  const platformAdvice = result?.platformAdvice;

  // Helper function to parse time string to seconds
  const parseTimeToSeconds = (timeStr: string): number => {
    const parts = timeStr.split(':');
    if (parts.length === 2) {
      return parseInt(parts[0]) * 60 + parseInt(parts[1]);
    } else if (parts.length === 3) {
      return parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
    }
    return 0;
  };


  useEffect(() => {
    const loadVideo = async () => {
      if (videoId && user) {
        // Load from database if accessing via notification
        try {
          const { data, error } = await supabase
            .from('processed_videos')
            .select('*')
            .eq('id', videoId)
            .eq('user_id', user.id)
            .single();

          if (error) throw error;
          
            if (data) {
            console.log('Video data loaded:', data);
            setVideoData(data);
            
            // Set initial trim values
            if (data.trim_start) setTrimStart(data.trim_start);
            if (data.trim_end) setTrimEnd(data.trim_end);
            
            // Get original video URL
            const { data: origUrlData } = supabase.storage
              .from('video-uploads')
              .getPublicUrl(data.original_video_path);
            setOriginalVideoUrl(origUrlData.publicUrl);
            
            // Always prefer processed video URL if available
            if (data.processed_video_url) {
              console.log('✅ Using processed video URL:', data.processed_video_url);
              console.log('📊 Video data:', { 
                id: data.id, 
                status: data.status,
                trim_start: data.trim_start, 
                trim_end: data.trim_end,
                processed_url: data.processed_video_url,
                original_path: data.original_video_path
              });
              // Force reload with cache-busting timestamp
              const processedUrl = `${data.processed_video_url}?t=${Date.now()}&bust=${Math.random()}`;
              console.log('🎬 Setting video URL to:', processedUrl);
              setClipUrl(processedUrl);
              setShowProcessor(false);
            } else if (data.processed_video_path) {
              console.log('✅ Using processed video path from storage');
              const { data: urlData } = supabase.storage
                .from('video-uploads')
                .getPublicUrl(data.processed_video_path);
              const processedUrl = `${urlData.publicUrl}?t=${Date.now()}&bust=${Math.random()}`;
              console.log('🎬 Setting video URL to:', processedUrl);
              setClipUrl(processedUrl);
              setShowProcessor(false);
            } else if (data.status === 'processing') {
              // Video is being processed server-side - poll for completion
              console.log('Video is processing server-side, will poll for completion');
              setShowProcessor(false);
              // Set up polling
              const pollInterval = setInterval(async () => {
                const { data: updatedData } = await supabase
                  .from('processed_videos')
                  .select('*')
                  .eq('id', data.id)
                  .single();
                  
                if (updatedData?.processed_video_url) {
                  clearInterval(pollInterval);
                  setClipUrl(`${updatedData.processed_video_url}?t=${Date.now()}`);
                  setVideoData(updatedData);
                  toast({
                    title: "Video Ready!",
                    description: "Your processed video is ready!",
                  });
                }
              }, 3000); // Poll every 3 seconds
              
              // Clean up interval after 2 minutes
              setTimeout(() => clearInterval(pollInterval), 120000);
            } else {
              // No processing needed
              console.log('Using original video');
              setClipUrl(origUrlData.publicUrl);
              setShowProcessor(false);
            }
          }
        } catch (err) {
          console.error('Failed to load video:', err);
          toast({
            title: "Error",
            description: "Failed to load video data",
            variant: "destructive",
          });
        } finally {
          setLoading(false);
        }
      } else if (result && user) {
        setLoading(false);
        
        // Set trim values if provided
        if (result.trimStart) setTrimStart(result.trimStart);
        if (result.trimEnd) setTrimEnd(result.trimEnd);
        
        // If we have a processed video URL from the result, use it
        if (result.processedVideoUrl) {
          console.log('✅ Using processed video from result:', result.processedVideoUrl);
          setClipUrl(result.processedVideoUrl);
        } else if (result.videoPath) {
          // Otherwise use the original video
          const { data: urlData } = supabase.storage
            .from('video-uploads')
            .getPublicUrl(result.videoPath);
          
          if (urlData?.publicUrl) {
            setClipUrl(urlData.publicUrl);
          }
        }
      } else {
        setLoading(false);
      }
    };

    loadVideo();
  }, [videoId, user]);

  const createClip = async () => {
    if ((!result && !videoData) || !user) return;

    try {
      setIsCreatingClip(true);
      setError(null);
      
      const dataToUse = videoData || result;
      
      console.log('🎬 Starting clip creation...');
      const { data, error: clipError } = await supabase.functions.invoke('create-clip', {
        body: {
          videoPath: dataToUse.videoPath || dataToUse.original_video_path,
          segments: dataToUse.editingPlan?.segments || [],
          aspectRatio: dataToUse.processing?.aspectRatio || dataToUse.aspect_ratio || '9:16',
          platform: dataToUse.processing?.platform || dataToUse.platform || 'TikTok',
          userId: user.id
        }
      });

      if (clipError) {
        throw clipError;
      }

      if (!data || !data.videoId) {
        throw new Error('No video ID returned from clip creation');
      }

      // For all processing (trimming), poll for server-side completion
      toast({
        title: "Processing Started",
        description: "Your video is being processed. This may take a few minutes...",
      });

      // Poll for completion
      const maxAttempts = 60; // 5 minutes max (5 second intervals)
      let attempt = 0;
      
      while (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
        attempt++;
        
        console.log(`Polling attempt ${attempt}/${maxAttempts}...`);
        
        const { data: videoRecord, error: fetchError } = await supabase
          .from('processed_videos')
          .select('*')
          .eq('id', data.videoId)
          .eq('user_id', user.id)
          .single();
        
        if (fetchError) {
          console.error('Error fetching video status:', fetchError);
          continue;
        }
        
        console.log('Video status:', videoRecord.status);
        
        if (videoRecord.status === 'completed' && videoRecord.processed_video_url) {
          console.log('✅ Processing complete!', videoRecord.processed_video_url);
          setVideoData(videoRecord);
          setClipUrl(`${videoRecord.processed_video_url}?t=${Date.now()}`);
          setIsCreatingClip(false);
          toast({
            title: "Success!",
            description: "Your processed video is ready!",
          });
          return;
        } else if (videoRecord.status === 'failed') {
          throw new Error('Video processing failed on the server');
        }
      }
      
      // Timeout reached
      throw new Error('Processing timeout - video is taking longer than expected. Please check back later.');
      
    } catch (err: any) {
      console.error('Clip creation error:', err);
      const errorMessage = err?.message || 'Failed to prepare clip.';
      setError(errorMessage);
      toast({
        title: "Processing Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsCreatingClip(false);
    }
  };


  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </ProtectedRoute>
    );
  }

  if (!result && !videoData) {
    navigate("/create-video");
    return null;
  }

  const analysis = videoData?.title ? {
    title: videoData.title,
    description: videoData.description,
    hashtags: videoData.hashtags || []
  } : result?.analysis;
  
  const processing = videoData ? {
    platform: videoData.platform,
    aspectRatio: videoData.aspect_ratio,
  } : result?.processing;
  
  const editingPlan = result?.editingPlan || null;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({
      title: "Copied!",
      description: "Text copied to clipboard",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
        <Navigation />
        <div className="max-w-4xl mx-auto px-6 pt-32 pb-16">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Link to="/create-video">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
          <div>
            <h1 className="text-3xl font-bold">Your Video is Ready! 🎉</h1>
            <p className="text-muted-foreground mt-1">
              AI analysis complete • {processing?.platform || 'TikTok'} • {processing?.aspectRatio || '9:16'}
            </p>
          </div>
          </div>

          {/* Success Message */}
          <Card className="p-6 mb-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-full bg-primary/20">
                <CheckCircle2 className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-2">Video Processing Complete</h3>
                <p className="text-muted-foreground">
                  Your video has been analyzed and optimized for {processing?.platform || 'your platform'}.
                </p>
              </div>
            </div>
          </Card>

          {/* Title & Description */}
          <Card className="p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-semibold">Generated Content</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground mb-2 block">Title</Label>
                <div className="flex items-center gap-2">
                  <p className="flex-1 text-lg font-medium">{analysis?.title || 'No title available'}</p>
                  {analysis?.title && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(analysis.title)}
                    >
                      {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-medium text-muted-foreground">Description</Label>
                  {analysis?.description && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(analysis.description)}
                      className="h-8"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
                  )}
                </div>
                <p className="text-sm p-3 rounded-lg bg-muted/30 border">
                  {analysis?.description || 'No description available'}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-medium text-muted-foreground">Hashtags</Label>
                  {analysis?.hashtags && analysis.hashtags.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(analysis.hashtags.map((tag: string) => `#${tag.replace(/^#+/, '')}`).join(' '))}
                      className="h-8"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy All
                    </Button>
                  )}
                </div>
                <p className="text-sm p-3 rounded-lg bg-muted/30 border font-mono">
                  {analysis?.hashtags && analysis.hashtags.length > 0
                    ? analysis.hashtags.map((tag: string) => `#${tag.replace(/^#+/, '')}`).join(' ')
                    : 'No hashtags available'}
                </p>
              </div>
            </div>
          </Card>

          {/* Transcription Section - Show if transcription was used */}
          {(videoData?.transcription_text || result?.transcriptionText) && (
            <Card className="p-6 mb-6 border-primary/20 bg-primary/5">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-semibold">Video Transcription</h2>
                <Badge variant="secondary" className="ml-2">AI Analyzed</Badge>
              </div>
              
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-medium text-muted-foreground">
                      What was said in the video
                    </Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(videoData?.transcription_text || result?.transcriptionText || '')}
                      className="h-8"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
                  </div>
                  <div className="p-4 rounded-lg bg-background border max-h-48 overflow-y-auto">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {videoData?.transcription_text || result?.transcriptionText}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    This transcription was used to generate the title, description, and hashtags above.
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Editing Plan - Only show if we have the editing plan data */}
          {editingPlan && (
            <Card className="p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Editing Instructions</h2>
              
              <div className="space-y-4">
                {/* Segments */}
                {editingPlan.segments && editingPlan.segments.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground mb-2 block">
                      Video Segments ({editingPlan.segments.length})
                    </Label>
                    <div className="space-y-2">
                      {editingPlan.segments.map((segment: any, index: number) => (
                        <div key={index} className="p-3 rounded-lg bg-muted/50 border">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium">
                              {segment.start}s - {segment.end}s
                            </span>
                            <Badge variant={segment.action === "keep" ? "default" : "outline"}>
                              {segment.action}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{segment.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Audio Suggestion */}
                {editingPlan.audioSuggestion && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground mb-2 block">
                      Audio Suggestion
                    </Label>
                    <p className="text-sm p-3 rounded-lg bg-muted/50 border">
                      {editingPlan.audioSuggestion}
                    </p>
                  </div>
                )}

              </div>
            </Card>
          )}

          {/* Platform & Audience Advisor Results */}
          {platformAdvice && (
            <Card className="p-6 mb-6 bg-gradient-to-br from-card via-primary/5 to-purple-500/5 border-primary/30">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-gradient-to-br from-primary to-purple-500">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    Platform & Audience Advisor
                    <Badge variant="outline" className="text-xs border-primary/50 bg-primary/5">
                      <Sparkles className="w-3 h-3 mr-1" />
                      AI
                    </Badge>
                  </h2>
                  <p className="text-sm text-muted-foreground">AI recommendations for distribution</p>
                </div>
              </div>

              <div className="space-y-4">
                {/* Platform Recommendations */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-primary flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Best Platforms
                  </h4>
                  <div className="grid gap-2">
                    {platformAdvice.platforms?.map((platform: any, idx: number) => (
                      <div 
                        key={platform.name}
                        className={`p-3 rounded-lg border transition-all ${
                          idx === 0 ? "bg-gradient-to-r from-primary/10 to-purple-500/10 border-primary/30" : "bg-secondary/30 border-border"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {platform.name.toLowerCase().includes('tiktok') && (
                              <svg viewBox="0 0 32 32" className="w-4 h-4" fill="currentColor">
                                <path d="M16.656 1.029c1.637-0.025 3.262-0.012 4.886-0.025 0.054 2.031 0.878 3.859 2.189 5.213l-0.002-0.002c1.411 1.271 3.247 2.095 5.271 2.235l0.028 0.002v5.036c-1.912-0.048-3.71-0.489-5.331-1.247l0.082 0.034c-0.784-0.377-1.447-0.764-2.077-1.196l0.052 0.034c-0.012 3.649 0.012 7.298-0.025 10.934-0.103 1.853-0.719 3.543-1.707 4.954l0.020-0.031c-1.652 2.366-4.328 3.919-7.371 4.011l-0.014 0c-0.123 0.006-0.268 0.009-0.414 0.009-1.73 0-3.347-0.482-4.725-1.319l0.040 0.023c-2.508-1.509-4.238-4.091-4.558-7.094l-0.004-0.041c-0.025-0.625-0.037-1.25-0.012-1.862 0.49-4.779 4.494-8.476 9.361-8.476 0.547 0 1.083 0.047 1.604 0.136l-0.056-0.008c0.025 1.849-0.050 3.699-0.050 5.548-0.423-0.153-0.911-0.242-1.42-0.242-1.868 0-3.457 1.194-4.045 2.861l-0.009 0.030c-0.133 0.427-0.21 0.918-0.21 1.426 0 0.206 0.013 0.41 0.037 0.61l-0.002-0.024c0.332 2.046 2.086 3.59 4.201 3.59 0.061 0 0.121-0.001 0.181-0.004l-0.009 0c1.463-0.044 2.733-0.831 3.451-1.994l0.010-0.018c0.267-0.372 0.45-0.822 0.511-1.311l0.001-0.014c0.125-2.237 0.075-4.461 0.087-6.698 0.012-5.036-0.012-10.060 0.025-15.083z"/>
                              </svg>
                            )}
                            {(platform.name.toLowerCase().includes('instagram') || platform.name.toLowerCase().includes('reels')) && <Instagram className="w-4 h-4" />}
                            {(platform.name.toLowerCase().includes('youtube') || platform.name.toLowerCase().includes('shorts')) && <Youtube className="w-4 h-4" />}
                            {platform.name.toLowerCase().includes('linkedin') && <Linkedin className="w-4 h-4" />}
                            {!platform.name.toLowerCase().includes('tiktok') && 
                             !platform.name.toLowerCase().includes('instagram') && 
                             !platform.name.toLowerCase().includes('youtube') && 
                             !platform.name.toLowerCase().includes('linkedin') && <Target className="w-4 h-4" />}
                            <span className="font-medium text-sm">{platform.name}</span>
                            {idx === 0 && (
                              <Badge className="bg-primary/20 text-primary border-0 text-xs">
                                Top Pick
                              </Badge>
                            )}
                          </div>
                          <Badge 
                            variant="outline" 
                            className={`font-bold ${
                              platform.score >= 8 ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-400" :
                              platform.score >= 6 ? "bg-amber-500/20 border-amber-500/30 text-amber-400" :
                              "bg-red-500/20 border-red-500/30 text-red-400"
                            }`}
                          >
                            {platform.score}/10
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">{platform.reason}</p>
                        {platform.bestPostingTime && (
                          <div className="flex items-center gap-1 text-xs text-primary/80">
                            <Clock className="w-3 h-3" />
                            Best time: {platform.bestPostingTime}
                          </div>
                        )}
                        <Progress value={platform.score * 10} className="h-1.5 mt-2" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Target Audience */}
                {platformAdvice.targetAudience && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-purple-400 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Target Audience
                    </h4>
                    <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Demographics</p>
                          <p className="text-sm font-medium">{platformAdvice.targetAudience.demographics}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Age Range</p>
                          <p className="text-sm font-medium">{platformAdvice.targetAudience.ageRange}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Tone</p>
                        <p className="text-sm font-medium">{platformAdvice.targetAudience.tone}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">Interests</p>
                        <div className="flex flex-wrap gap-1.5">
                          {platformAdvice.targetAudience.interests?.map((interest: string, idx: number) => (
                            <Badge 
                              key={idx} 
                              variant="outline" 
                              className="text-xs border-purple-500/30 bg-purple-500/5"
                            >
                              {interest}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Content Tips */}
                {platformAdvice.contentTips && platformAdvice.contentTips.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4" />
                      Content Tips
                    </h4>
                    <div className="space-y-2">
                      {platformAdvice.contentTips.map((tip: string, idx: number) => (
                        <div 
                          key={idx}
                          className="flex items-start gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20"
                        >
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <p className="text-xs">{tip}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* AI Audio Suggestions */}
          <AudioSuggestions 
            videoId={videoData?.id || videoId}
            niche={videoData?.niche || result?.niche}
            title={analysis?.title}
            description={analysis?.description}
            transcription={videoData?.transcription_text || result?.transcriptionText}
            savedSuggestions={videoData?.audio_suggestions as any}
          />

          {/* Download Section */}
          <Card className="p-6">
            {isCreatingClip ? (
              <div className="text-center py-8">
                <Loader2 className="w-12 h-12 mx-auto mb-4 text-primary animate-spin" />
                <h3 className="text-lg font-semibold mb-2">Preparing Your Clip...</h3>
                <p className="text-muted-foreground">
                  Getting everything ready for processing...
                </p>
              </div>
            ) : error ? (
              <div className="text-center py-8">
                <Video className="w-12 h-12 mx-auto mb-4 text-destructive" />
                <h3 className="text-lg font-semibold mb-2 text-destructive">Processing Failed</h3>
                <p className="text-muted-foreground mb-6 text-sm">{error}</p>
                <div className="flex gap-3 justify-center">
                  <Button onClick={createClip} disabled={isCreatingClip}>
                    {isCreatingClip ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    Try Again
                  </Button>
                  <Button variant="outline" onClick={() => navigate("/create-video")}>
                    Create New Video
                  </Button>
                </div>
              </div>
            ) : clipUrl ? (
              <>
                <div className="text-center py-8">
                  {videoData?.status === 'processing' ? (
                    <>
                      <Loader2 className="w-12 h-12 mx-auto mb-4 text-primary animate-spin" />
                      <h3 className="text-lg font-semibold mb-2">Processing Video...</h3>
                      <p className="text-muted-foreground">
                        Processing your video. This may take a few minutes...
                      </p>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-12 h-12 mx-auto mb-4 text-green-600" />
                      <h3 className="text-lg font-semibold mb-2">Your Clip is Ready!</h3>
                      {videoData?.trim_start && videoData?.trim_end && (
                        <div className="mb-4 p-3 bg-primary/10 border border-primary/20 rounded-lg">
                          <p className="text-sm font-medium text-primary">
                            <Scissors className="w-4 h-4 inline mr-2" />
                            Trimmed from {videoData.trim_start} to {videoData.trim_end}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Expected duration: ~{Math.round(parseTimeToSeconds(videoData.trim_end) - parseTimeToSeconds(videoData.trim_start))} seconds
                          </p>
                        </div>
                      )}
                      <div className="mb-6">
                         <video
                          key={clipUrl}
                          src={clipUrl}
                          controls
                          className="w-full max-w-md mx-auto rounded-lg"
                          crossOrigin="anonymous"
                          preload="metadata"
                          onError={(e) => {
                            console.error('❌ Video load error:', e);
                            console.error('❌ Video URL that failed:', clipUrl);
                            console.error('❌ Video element:', e.target);
                          }}
                          onLoadedMetadata={(e) => {
                            const video = e.target as HTMLVideoElement;
                            console.log('✅ Video loaded successfully!');
                            console.log('📺 Video duration:', video.duration, 'seconds');
                            console.log('📺 Video dimensions:', video.videoWidth, 'x', video.videoHeight);
                            console.log('📺 Video source:', video.currentSrc);
                            console.log('📺 Expected trim:', videoData?.trim_start, 'to', videoData?.trim_end);
                            setVideoDuration(video.duration);
                            
                            // Alert if video duration doesn't match trim
                            if (videoData?.trim_start && videoData?.trim_end) {
                              const expectedDuration = parseTimeToSeconds(videoData.trim_end) - parseTimeToSeconds(videoData.trim_start);
                              if (Math.abs(video.duration - expectedDuration) > 2) {
                                console.warn('⚠️ WARNING: Video duration mismatch!');
                                console.warn('Expected:', expectedDuration, 'seconds');
                                console.warn('Actual:', video.duration, 'seconds');
                                console.warn('This suggests the original video is being loaded instead of the trimmed version');
                              }
                            }
                          }}
                        />
                      </div>
                      <div className="flex gap-3 justify-center flex-wrap">
                        <Button onClick={() => {
                          const link = document.createElement('a');
                          link.href = clipUrl;
                          link.download = 'viral-clip.mp4';
                          link.click();
                        }}>
                          <Download className="w-4 h-4 mr-2" />
                          Download Video
                        </Button>
                        <Button variant="outline" onClick={() => window.open(clipUrl, '_blank')}>
                          <Video className="w-4 h-4 mr-2" />
                          Open in New Tab
                        </Button>
                        <Button variant="outline" onClick={() => navigate("/create-video")}>
                          Create Another
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <Video className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Ready to Create Clip</h3>
                <p className="text-muted-foreground mb-6">
                  Generate your video clip with AI editing.
                </p>
                <Button onClick={createClip}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Clip
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default VideoResult;
