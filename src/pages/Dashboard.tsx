import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Calendar, Video, Trash2, Sparkles, Loader2, Zap, Layers, ChevronLeft, ChevronRight, HardDrive, Link2, Coins } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { OnboardingTour } from "@/components/OnboardingTour";
import { ReferralSourceSurvey } from "@/components/ReferralSourceSurvey";
import { useReferralSurvey } from "@/hooks/useReferralSurvey";
 import { AdminReferralSources } from "@/components/AdminReferralSources";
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

// Use centralized constants for storage limits
import { getVideoLimitForUser, CREDIT_PACK } from '@/lib/constants';

// Admin account with bypass access
const ADMIN_USER_ID = '77f35dc5-b575-4a1e-b5d7-74764f301476';
const BULK_ACCESS_USER_IDS = ['4ff8eac4-b7fb-4f1c-982a-96f9a174fed3']; // Rit

interface ProcessedVideo {
  id: string;
  title: string;
  description: string | null;
  niche: string | null;
  platform: string | null;
  status: string;
  created_at: string;
  hashtags: string[] | null;
  bulk_session_id: string | null;
}

interface BulkGroup {
  sessionId: string;
  videos: ProcessedVideo[];
  createdAt: string;
}

type ClipItem = { type: 'single'; video: ProcessedVideo } | { type: 'bulk'; group: BulkGroup };

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, profile, subscriptionData, session } = useAuth();
  const { toast } = useToast();
  const [videos, setVideos] = useState<ProcessedVideo[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [videoToDelete, setVideoToDelete] = useState<string | null>(null);
  const [bulkToDelete, setBulkToDelete] = useState<BulkGroup | null>(null);
  const [deletingBulkId, setDeletingBulkId] = useState<string | null>(null);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [bulkCarouselIndex, setBulkCarouselIndex] = useState<Record<string, number>>({});
  
  // Referral survey state
  const { hasCompletedSurvey, loading: surveyLoading, markAsCompleted } = useReferralSurvey(user?.id);

  const isAdmin = user?.id === ADMIN_USER_ID;
  const hasBulkAccess = BULK_ACCESS_USER_IDS.includes(user?.id || '');
  const isPro = isAdmin || hasBulkAccess || !!subscriptionData?.product_id;

  const rawName = (profile?.display_name || profile?.username || "").trim();
  const firstName = rawName ? rawName.split(/\s+/)[0] : "";
  const greeting = firstName ? `Welcome back, ${firstName}! 👋` : "Welcome back 👋";

  const ONBOARDING_COMPLETED_KEY = 'viralbot_onboarding_completed';

  // Check if onboarding should be shown (after survey is completed)
  useEffect(() => {
    if (!profile || !user) return;
    
    // Check localStorage first
    const localOnboardingCompleted = localStorage.getItem(`${ONBOARDING_COMPLETED_KEY}_${user.id}`);
    if (localOnboardingCompleted === 'true') return;
    
    // Only show if survey is done AND onboarding is not completed
    if (hasCompletedSurvey === true && profile.onboarding_completed === false) {
      setShowOnboarding(true);
    }
  }, [profile, hasCompletedSurvey, user]);

  // Simple one-time fetch - no spinners, no timeouts, no complexity
  useEffect(() => {
    if (!user?.id) return;

    supabase
      .from('processed_videos')
      .select('id,title,description,niche,platform,status,created_at,hashtags,bulk_session_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30) // Fetch more to account for bulk groups
      .then(({ data }) => {
        if (data) setVideos(data as ProcessedVideo[]);
      });
  }, [user?.id]);

  // Group videos into single items and bulk groups
  const clipItems: ClipItem[] = (() => {
    const bulkGroups = new Map<string, ProcessedVideo[]>();
    const singleVideos: ProcessedVideo[] = [];

    videos.forEach(video => {
      if (video.bulk_session_id) {
        const existing = bulkGroups.get(video.bulk_session_id) || [];
        existing.push(video);
        bulkGroups.set(video.bulk_session_id, existing);
      } else {
        singleVideos.push(video);
      }
    });

    const items: ClipItem[] = [];
    
    // Add single videos
    singleVideos.forEach(video => {
      items.push({ type: 'single', video });
    });

    // Add bulk groups
    bulkGroups.forEach((groupVideos, sessionId) => {
      items.push({
        type: 'bulk',
        group: {
          sessionId,
          videos: groupVideos.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
          createdAt: groupVideos[0].created_at
        }
      });
    });

    // Sort by most recent and limit to 10 items
    return items
      .sort((a, b) => {
        const dateA = a.type === 'single' ? a.video.created_at : a.group.createdAt;
        const dateB = b.type === 'single' ? b.video.created_at : b.group.createdAt;
        return new Date(dateB).getTime() - new Date(dateA).getTime();
      })
      .slice(0, 10);
  })();

  const handleDeleteVideo = async (videoId: string) => {
    if (!user) return;
    
    try {
      setDeletingId(videoId);
      
      const { error } = await supabase
        .from('processed_videos')
        .delete()
        .eq('id', videoId)
        .eq('user_id', user.id);

      if (error) throw error;

      setVideos(prev => prev.filter(v => v.id !== videoId));
      toast({ title: "Video Deleted" });
    } catch (error) {
      console.error('Error deleting video:', error);
      toast({ title: "Error", description: "Failed to delete video.", variant: "destructive" });
    } finally {
      setDeletingId(null);
      setVideoToDelete(null);
    }
  };

  const handleDeleteBulkGroup = async (group: BulkGroup) => {
    if (!user) return;
    
    try {
      setDeletingBulkId(group.sessionId);
      
      // Delete all videos in the bulk group
      const videoIds = group.videos.map(v => v.id);
      const { error } = await supabase
        .from('processed_videos')
        .delete()
        .in('id', videoIds)
        .eq('user_id', user.id);

      if (error) throw error;

      setVideos(prev => prev.filter(v => !videoIds.includes(v.id)));
      toast({ title: "Bulk Videos Deleted", description: `${videoIds.length} videos deleted successfully.` });
    } catch (error) {
      console.error('Error deleting bulk videos:', error);
      toast({ title: "Error", description: "Failed to delete bulk videos.", variant: "destructive" });
    } finally {
      setDeletingBulkId(null);
      setBulkToDelete(null);
    }
  };

  const handleBulkUploadClick = () => {
    if (isPro) {
      navigate("/bulk-upload");
    } else {
      setShowUpgradeDialog(true);
    }
  };

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  const handleSurveyComplete = () => {
    markAsCompleted();
  };

  // Show referral survey first for new users who haven't completed it
  if (!surveyLoading && hasCompletedSurvey === false && user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <ReferralSourceSurvey 
          userId={user.id} 
          onComplete={handleSurveyComplete} 
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navigation />
      
      {/* Onboarding Tour */}
      {showOnboarding && user && (
        <OnboardingTour 
          userId={user.id} 
          onComplete={handleOnboardingComplete} 
        />
      )}
      
      <main className="container mx-auto px-6 pt-32 pb-16 flex-1">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            {greeting}
          </h1>
          <div className="flex items-center gap-3 flex-wrap">
            {/* Storage Indicator */}
            {(() => {
               const storageLimit = getVideoLimitForUser({
                 productId: subscriptionData?.product_id,
                 userId: user?.id,
                 isAdmin,
               });
              const videoCount = videos.length;
              const percentage = Math.min((videoCount / storageLimit) * 100, 100);
              const isAtLimit = videoCount >= storageLimit;
              
              return (
                <div 
                  className={`inline-flex items-center gap-3 px-4 py-2 rounded-full border transition-all ${
                    isAtLimit 
                      ? 'bg-destructive/10 border-destructive/50' 
                      : 'bg-muted/50 border-border hover:border-primary/30'
                  }`}
                >
                  <HardDrive className={`w-4 h-4 ${isAtLimit ? 'text-destructive' : 'text-muted-foreground'}`} />
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold text-sm ${isAtLimit ? 'text-destructive' : 'text-foreground'}`}>
                      {videoCount}/{storageLimit}
                    </span>
                    <div className="w-16 h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${
                          isAtLimit 
                            ? 'bg-destructive' 
                            : percentage > 80 
                              ? 'bg-amber-500' 
                              : 'bg-primary'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}
            
            {/* Credits Display */}
            {profile?.credits !== undefined && (
              <div className="flex flex-col items-end gap-1">
                <div 
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border ${
                    profile.credits < 10
                      ? 'bg-gradient-to-r from-red-500/20 via-red-600/20 to-red-500/20 border-red-500/50'
                      : 'bg-gradient-to-r from-primary/20 via-purple-500/20 to-pink-500/20 border-primary/30'
                  }`}
                  data-tour="credits-display"
                >
                  <Sparkles className={`w-4 h-4 ${profile.credits < 10 ? 'text-red-500' : 'text-primary'}`} />
                  <span className={`font-semibold ${profile.credits < 10 ? 'text-red-500' : 'text-foreground'}`}>{profile.credits}</span>
                  <span className={`text-sm ${profile.credits < 10 ? 'text-red-400' : 'text-muted-foreground'}`}>credits</span>
                </div>
                {profile.credits < 10 && (
                  <button
                    onClick={async () => {
                      try {
                        const { data, error } = await supabase.functions.invoke('create-checkout', {
                          body: { price_id: CREDIT_PACK.PRICE_ID },
                          headers: { Authorization: `Bearer ${session?.access_token}` },
                        });
                        if (error) throw error;
                        if (data?.url) window.open(data.url, '_blank');
                      } catch (err) {
                        console.error('Error creating checkout:', err);
                        toast({ title: "Error", description: "Failed to open checkout. Please try again.", variant: "destructive" });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-red-500/20 via-red-600/20 to-red-500/20 border border-red-500/50 text-red-400 hover:text-red-300 hover:border-red-400/60 transition-colors cursor-pointer"
                  >
                    <Coins className="w-3 h-3" />
                    Refill 10 credits — $0.99
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Create Something New
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {/* Create Video */}
            <Card 
              className="bg-card border-border hover:border-primary/50 transition-all cursor-pointer group"
              onClick={() => navigate("/create-video")}
              data-tour="create-video-btn"
            >
              <CardContent className="p-6 flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <Video className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-1">Create Video</h3>
                <p className="text-sm text-muted-foreground">Upload and transform a video into viral content</p>
              </CardContent>
            </Card>

            {/* Bulk Upload - Premium Shiny Card */}
            <Card 
              className="relative overflow-hidden border-0 hover:scale-[1.02] transition-all duration-300 cursor-pointer group bg-gradient-to-br from-violet-600/90 via-purple-600/90 to-fuchsia-600/90 shadow-2xl shadow-purple-500/25"
              onClick={handleBulkUploadClick}
              data-tour="bulk-upload-btn"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
              <div className="absolute -inset-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 rounded-xl blur-xl opacity-40 group-hover:opacity-70 transition-opacity duration-500 -z-10" />
              <div className="absolute top-3 right-3 z-10">
                <Badge className="bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 text-white border-0 shadow-lg text-xs font-bold px-2.5 py-1 animate-pulse">
                  PRO
                </Badge>
              </div>
              <CardContent className="relative p-6 flex flex-col items-center text-center z-10">
                <div className="relative w-16 h-16 mb-4">
                  <div className="absolute inset-0 bg-white/30 rounded-full blur-xl group-hover:scale-125 transition-transform duration-500" />
                  <div className="relative w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30 group-hover:bg-white/30 transition-all shadow-lg">
                    <Zap className="w-8 h-8 text-white drop-shadow-lg" />
                  </div>
                </div>
                <h3 className="font-bold text-white text-lg mb-1 drop-shadow-md">Bulk Upload</h3>
                <p className="text-sm text-white/80">Process 3-15 videos at once</p>
              </CardContent>
            </Card>

            {/* Connect Social Accounts - Blue Theme */}
            <Card 
              className="relative overflow-hidden border-0 hover:scale-[1.02] transition-all duration-300 cursor-pointer group bg-gradient-to-br from-blue-600/90 via-cyan-600/90 to-sky-600/90 shadow-2xl shadow-blue-500/25"
              onClick={() => isPro ? navigate("/connect-social") : setShowUpgradeDialog(true)}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 via-cyan-500 to-sky-500 rounded-xl blur-xl opacity-40 group-hover:opacity-70 transition-opacity duration-500 -z-10" />
              <div className="absolute top-3 right-3 z-10">
                <Badge className="bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 text-white border-0 shadow-lg text-xs font-bold px-2.5 py-1 animate-pulse">
                  PRO
                </Badge>
              </div>
              <CardContent className="relative p-6 flex flex-col items-center text-center z-10">
                <div className="relative w-16 h-16 mb-4">
                  <div className="absolute inset-0 bg-white/30 rounded-full blur-xl group-hover:scale-125 transition-transform duration-500" />
                  <div className="relative w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30 group-hover:bg-white/30 transition-all shadow-lg">
                    <Link2 className="w-8 h-8 text-white drop-shadow-lg" />
                  </div>
                </div>
                <h3 className="font-bold text-white text-lg mb-1 drop-shadow-md">Connect Social Accounts</h3>
                <p className="text-sm text-white/80">Link TikTok & Instagram</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Recent Videos */}
        <section data-tour="recent-clips">
          <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
            <Play className="w-5 h-5 text-primary" />
            Recent Clips
          </h2>
          
          {clipItems.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="text-center py-12">
                <Play className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No clips yet. Create your first video!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {clipItems.map((item) => {
                if (item.type === 'single') {
                  const video = item.video;
                  return (
                    <Card 
                      key={video.id} 
                      className="bg-card border-border hover:border-primary/50 transition-all cursor-pointer group hover:shadow-lg hover:shadow-primary/10"
                      onClick={() => navigate(`/clip/${video.id}`)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-medium text-foreground line-clamp-2 text-sm flex-1 pr-2">
                            {video.title}
                          </h3>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7 -mt-1 -mr-1 shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              setVideoToDelete(video.id);
                            }}
                            disabled={deletingId === video.id}
                          >
                            {deletingId === video.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">
                          {format(new Date(video.created_at), 'MMM dd, yyyy')}
                        </p>
                        {video.niche && (
                          <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                            {video.niche}
                          </Badge>
                        )}
                      </CardContent>
                    </Card>
                  );
                } else {
                  // Bulk group card with carousel
                  const { group } = item;
                  const currentIndex = bulkCarouselIndex[group.sessionId] || 0;
                  const currentVideo = group.videos[currentIndex];
                  
                  const handlePrev = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    setBulkCarouselIndex(prev => ({
                      ...prev,
                      [group.sessionId]: currentIndex === 0 ? group.videos.length - 1 : currentIndex - 1
                    }));
                  };
                  
                  const handleNext = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    setBulkCarouselIndex(prev => ({
                      ...prev,
                      [group.sessionId]: currentIndex === group.videos.length - 1 ? 0 : currentIndex + 1
                    }));
                  };
                  
                  const handleDotClick = (e: React.MouseEvent, index: number) => {
                    e.stopPropagation();
                    setBulkCarouselIndex(prev => ({
                      ...prev,
                      [group.sessionId]: index
                    }));
                  };
                  
                  return (
                    <Card 
                      key={group.sessionId} 
                      className="bg-gradient-to-br from-card to-purple-500/5 border-purple-500/30 hover:border-purple-500/50 transition-all cursor-pointer group/card hover:shadow-lg hover:shadow-purple-500/10"
                      onClick={() => navigate(`/clip/${currentVideo.id}`)}
                    >
                      <CardContent className="p-4">
                        {/* Header with badge and delete button */}
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-md bg-purple-500/20">
                              <Layers className="w-3.5 h-3.5 text-purple-400" />
                            </div>
                            <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 text-[10px] px-2 py-0.5">
                              Bulk • {group.videos.length} videos
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover/card:opacity-100 transition-opacity h-7 w-7 -mt-1 -mr-1 shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBulkToDelete(group);
                            }}
                            disabled={deletingBulkId === group.sessionId}
                          >
                            {deletingBulkId === group.sessionId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </Button>
                        </div>
                        
                        {/* Current video display with navigation arrows */}
                        <div className="relative mb-3">
                          {group.videos.length > 1 && (
                            <button
                              onClick={handlePrev}
                              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 z-10 p-1 rounded-full bg-background/80 border border-border/50 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-background"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>
                          )}
                          
                          <div className="px-4">
                            <h3 className="font-medium text-foreground line-clamp-2 text-sm mb-1">
                              {currentVideo.title}
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                              Video {currentIndex + 1} of {group.videos.length}
                            </p>
                          </div>
                          
                          {group.videos.length > 1 && (
                            <button
                              onClick={handleNext}
                              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1 z-10 p-1 rounded-full bg-background/80 border border-border/50 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-background"
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        
                        {/* Navigation dots */}
                        {group.videos.length > 1 && (
                          <div className="flex justify-center gap-1.5 mb-3">
                            {group.videos.map((_, idx) => (
                              <button
                                key={idx}
                                onClick={(e) => handleDotClick(e, idx)}
                                className={`w-2 h-2 rounded-full transition-all ${
                                  idx === currentIndex 
                                    ? 'bg-purple-500 scale-110' 
                                    : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                        
                        <p className="text-xs text-muted-foreground mb-2">
                          {format(new Date(group.createdAt), 'MMM dd, yyyy')}
                        </p>
                        
                        {/* Show hashtags from current video if available */}
                        {currentVideo?.hashtags && currentVideo.hashtags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {currentVideo.hashtags.slice(0, 2).map((tag, i) => (
                              <Badge key={i} variant="secondary" className="text-[10px] px-1.5 py-0">
                                #{tag}
                              </Badge>
                            ))}
                            {currentVideo.hashtags.length > 2 && (
                              <span className="text-[10px] text-muted-foreground">+{currentVideo.hashtags.length - 2}</span>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                }
              })}
            </div>
          )}
        </section>

         {/* Admin Section - Referral Sources */}
         {isAdmin && (
           <section className="mb-10">
             <AdminReferralSources />
           </section>
         )}
      </main>
      
      <Footer />

      {/* Delete Single Video Confirmation Dialog */}
      <AlertDialog open={!!videoToDelete} onOpenChange={() => setVideoToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Video?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => videoToDelete && handleDeleteVideo(videoToDelete)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Bulk Group Confirmation Dialog */}
      <AlertDialog open={!!bulkToDelete} onOpenChange={() => setBulkToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete All Bulk Videos?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all {bulkToDelete?.videos.length} videos in this bulk session. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => bulkToDelete && handleDeleteBulkGroup(bulkToDelete)}
            >
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upgrade Dialog for Free Users */}
      <AlertDialog open={showUpgradeDialog} onOpenChange={setShowUpgradeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              Upgrade to Pro
            </AlertDialogTitle>
            <AlertDialogDescription>
              Upgrade to Pro to connect your social media accounts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Maybe Later</AlertDialogCancel>
            <AlertDialogAction
              className="bg-gradient-to-r from-primary via-purple-500 to-pink-500 text-white border-0"
              onClick={() => navigate("/pricing")}
            >
              View Plans
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Dashboard;