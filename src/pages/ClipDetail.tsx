import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/Navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { TimeoutError, withTimeout } from "@/lib/withTimeout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  ArrowLeft, 
  Download, 
  Play, 
  Calendar, 
  Copy, 
  CheckCircle2, 
  ExternalLink,
  Hash,
  Settings2,
  Music2,
  FileText,
  ChevronLeft,
  ChevronRight,
  Layers
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { AudioSuggestions } from "@/components/AudioSuggestions";
import { PlatformAdvisor } from "@/components/PlatformAdvisor";

interface ClipData {
  id: string;
  title: string;
  description: string | null;
  niche: string | null;
  platform: string | null;
  aspect_ratio: string | null;
  original_video_path: string;
  processed_video_url: string | null;
  processed_video_path: string | null;
  hashtags: string[] | null;
  status: string;
  created_at: string;
  duration: string | null;
  transcription_text: string | null;
  audio_suggestions: any;
  bulk_session_id: string | null;
}

interface BulkSessionVideo {
  id: string;
  title: string;
}

const ClipDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [clip, setClip] = useState<ClipData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [bulkSessionVideos, setBulkSessionVideos] = useState<BulkSessionVideo[]>([]);

  const LOAD_TIMEOUT_MS = 15_000;

  useEffect(() => {
    if (authLoading) return;
    if (!user || !id) return;

    void loadClip(id, user.id);
  }, [id, user?.id, authLoading]);

  const loadClip = async (clipId: string, userId: string) => {
    try {
      setLoading(true);

      const { data, error } = await withTimeout(
        supabase
          .from("processed_videos")
          .select(
            "id,title,description,niche,platform,aspect_ratio,original_video_path,processed_video_url,processed_video_path,hashtags,status,created_at,duration,transcription_text,audio_suggestions,bulk_session_id"
          )
          .eq("id", clipId)
          .eq("user_id", userId)
          .maybeSingle(),
        LOAD_TIMEOUT_MS,
        "Loading this clip timed out. Please try again."
      );

      if (error) throw error;

      if (!data) {
        toast({
          title: "Not Found",
          description: "Clip not found or you don't have access.",
          variant: "destructive",
        });
        navigate("/dashboard", { replace: true });
        return;
      }

      setClip(data);
      
      // If part of a bulk session, load sibling videos for navigation
      if (data.bulk_session_id) {
        const { data: siblings } = await supabase
          .from("processed_videos")
          .select("id, title")
          .eq("bulk_session_id", data.bulk_session_id)
          .eq("user_id", userId)
          .order("created_at", { ascending: true });
        
        if (siblings) {
          setBulkSessionVideos(siblings);
        }
      } else {
        setBulkSessionVideos([]);
      }
    } catch (err) {
      console.error('Failed to load clip:', err);
      toast({
        title: err instanceof TimeoutError ? "Timed out" : "Error",
        description: err instanceof TimeoutError ? err.message : "Failed to load clip details.",
        variant: "destructive",
      });
      setClip(null);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast({
        title: "Copied!",
        description: `${field} copied to clipboard`,
      });
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const normalizeStoragePath = (path: string) => {
    // Legacy bulk path (incorrect for current storage RLS): bulk-uploads/{uid}/file
    // Correct path: {uid}/bulk-uploads/file
    if (path.startsWith('bulk-uploads/')) {
      const parts = path.split('/');
      const uid = parts[1];
      const rest = parts.slice(2).join('/');
      if (uid && rest) return `${uid}/bulk-uploads/${rest}`;
    }
    return path;
  };

  const getVideoUrl = () => {
    // Prefer processed video if available
    if (clip?.processed_video_url) return clip.processed_video_url;
    
    // Fallback to original video path (common for bulk uploads)
    if (clip?.original_video_path) {
      const bucket = 'video-uploads';
      const normalizedPath = normalizeStoragePath(clip.original_video_path);
      
      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(normalizedPath);
      return data.publicUrl;
    }
    return null;
  };

  const handleDownload = (url: string | null) => {
    if (!clip || !url) return;

    const link = document.createElement('a');
    link.href = url;
    link.download = `${clip.title.replace(/[^a-z0-9]/gi, '_')}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  // Get current video index and navigation helpers for bulk sessions
  const currentBulkIndex = bulkSessionVideos.findIndex(v => v.id === clip?.id);
  const hasBulkNav = bulkSessionVideos.length > 1;
  const prevVideo = hasBulkNav && currentBulkIndex > 0 ? bulkSessionVideos[currentBulkIndex - 1] : null;
  const nextVideo = hasBulkNav && currentBulkIndex < bulkSessionVideos.length - 1 ? bulkSessionVideos[currentBulkIndex + 1] : null;

  const getOriginalVideoUrl = () => {
    if (!clip?.original_video_path) return null;
    const { data } = supabase.storage
      .from('video-uploads')
      .getPublicUrl(clip.original_video_path);
    return data.publicUrl;
  };

  // Loading skeleton
  if (loading || authLoading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-background">
          <Navigation />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-16">
            <Skeleton className="h-10 w-48 mb-8" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <Skeleton className="aspect-video rounded-xl" />
                <div className="flex gap-3">
                  <Skeleton className="h-12 flex-1" />
                  <Skeleton className="h-12 w-24" />
                </div>
                <Skeleton className="aspect-video rounded-xl" />
              </div>
              <div className="space-y-4">
                <Skeleton className="h-32" />
                <Skeleton className="h-24" />
                <Skeleton className="h-32" />
                <Skeleton className="h-24" />
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!clip) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-background">
          <Navigation />
          <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16">
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle>Clip unavailable</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  We couldn't load this clip. It may have been deleted, or you may not have access.
                </p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => navigate("/dashboard")}>Back to Dashboard</Button>
                  <Button onClick={() => id && user && loadClip(id, user.id)}>Retry</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const videoUrl = getVideoUrl();
  const hashtagsText = clip.hashtags?.map(tag => tag.startsWith('#') ? tag : `#${tag}`).join(' ') || '';

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-16">
          {/* Back Button */}
          <Link to="/dashboard">
            <Button variant="ghost" size="sm" className="gap-2 mb-6">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Videos */}
            <div className="space-y-4">
              {/* AI-Generated Clip */}
              <Card className="border-border/50">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-base font-semibold">AI-Generated Clip</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="relative bg-black rounded-lg overflow-hidden">
                    {videoUrl ? (
                      <video
                        src={videoUrl}
                        controls
                        className="w-full aspect-video object-contain"
                      />
                    ) : (
                      <div className="aspect-video flex items-center justify-center bg-muted">
                        <div className="text-center text-muted-foreground">
                          <Play className="w-12 h-12 mx-auto mb-2 opacity-50" />
                          <p>Video unavailable</p>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="mt-3 flex gap-2">
                    <Button 
                      onClick={() => handleDownload(videoUrl)} 
                      className="flex-1 gap-2"
                      disabled={!videoUrl}
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </Button>
                    {videoUrl && (
                      <Button 
                        variant="outline" 
                        onClick={() => window.open(videoUrl, '_blank')}
                        className="gap-2"
                      >
                        <Play className="w-4 h-4" />
                        Open
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Original Video */}
              {clip.original_video_path && clip.processed_video_url && (
                <Card className="border-border/50">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-base font-semibold">Original Video</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <video
                      src={getOriginalVideoUrl() || ''}
                      controls
                      className="w-full aspect-video object-contain bg-black rounded-lg"
                    />
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column - Metadata */}
            <div className="space-y-4">
              {/* Title & Meta - No card, just text */}
              <div>
                <h1 className="text-2xl font-bold mb-2 leading-tight">{clip.title}</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(clip.created_at), 'MMMM dd, yyyy')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {clip.bulk_session_id && (
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0">
                      <Layers className="w-3 h-3 mr-1" />
                      Bulk Upload
                    </Badge>
                  )}
                  {clip.niche && (
                    <Badge variant="secondary">{clip.niche}</Badge>
                  )}
                  {clip.platform && (
                    <Badge variant="outline">{clip.platform}</Badge>
                  )}
                  {clip.aspect_ratio && (
                    <Badge variant="outline">{clip.aspect_ratio}</Badge>
                  )}
                </div>
                
                {/* Bulk session navigation */}
                {hasBulkNav && (
                  <div className="mt-4 p-3 rounded-lg bg-purple-500/10 border border-purple-500/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-muted-foreground">
                        Video {currentBulkIndex + 1} of {bulkSessionVideos.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!prevVideo}
                        onClick={() => prevVideo && navigate(`/clip/${prevVideo.id}`)}
                        className="gap-1"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Prev
                      </Button>
                      
                      {/* Navigation dots */}
                      <div className="flex-1 flex justify-center gap-1.5">
                        {bulkSessionVideos.map((video, idx) => (
                          <button
                            key={video.id}
                            onClick={() => navigate(`/clip/${video.id}`)}
                            title={video.title}
                            className={`w-2 h-2 rounded-full transition-all ${
                              idx === currentBulkIndex 
                                ? 'bg-purple-500 scale-125' 
                                : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
                            }`}
                          />
                        ))}
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!nextVideo}
                        onClick={() => nextVideo && navigate(`/clip/${nextVideo.id}`)}
                        className="gap-1"
                      >
                        Next
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              {clip.description && (
                <Card className="border-border/50">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">Description</CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(clip.description!, 'Description')}
                        className="h-7 gap-1 text-xs"
                      >
                        {copiedField === 'Description' ? (
                          <CheckCircle2 className="w-3 h-3 text-primary" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        Copy
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 pt-0">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {clip.description}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Hashtags */}
              {clip.hashtags && clip.hashtags.length > 0 && (
                <Card className="border-border/50">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">Hashtags</CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(hashtagsText, 'Hashtags')}
                        className="h-7 gap-1 text-xs"
                      >
                        {copiedField === 'Hashtags' ? (
                          <CheckCircle2 className="w-3 h-3 text-primary" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        Copy All
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 pt-0">
                    <div className="flex flex-wrap gap-1.5">
                      {clip.hashtags.map((tag, index) => (
                        <Badge 
                          key={index} 
                          variant="secondary"
                          className="cursor-pointer hover:bg-secondary/80 transition-colors text-xs"
                          onClick={() => copyToClipboard(tag.startsWith('#') ? tag : `#${tag}`, 'Tag')}
                        >
                          #{tag.replace(/^#/, '')}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Clip Settings */}
              <Card className="border-border/50">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm font-medium">Clip Settings</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Platform:</span>
                      <span className="font-medium">{clip.platform || 'Auto'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Aspect Ratio:</span>
                      <span className="font-medium">{clip.aspect_ratio || '9:16'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Niche:</span>
                      <span className="font-medium">{clip.niche || 'General'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Audio Suggestions */}
              <AudioSuggestions
                videoId={clip.id}
                niche={clip.niche}
                title={clip.title}
                description={clip.description}
                transcription={clip.transcription_text}
                savedSuggestions={clip.audio_suggestions}
                compact={true}
              />

              {/* Platform & Audience Advisor */}
              <PlatformAdvisor
                transcription={clip.transcription_text || undefined}
                description={clip.description || undefined}
                niche={clip.niche || undefined}
                fileName={clip.title}
              />
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default ClipDetail;
