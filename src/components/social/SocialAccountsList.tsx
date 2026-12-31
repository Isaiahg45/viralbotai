import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Instagram, Youtube, Plus, Trash2, ExternalLink, Loader2, Link2, Users, Heart, UserPlus, RefreshCw, FileText, Clock } from "lucide-react";
import { MockOAuthDialog } from "./MockOAuthDialog";

interface SocialAccount {
  id: string;
  platform: string;
  account_name: string;
  account_id: string;
  profile_picture_url: string | null;
  is_connected: boolean;
  created_at: string;
  followers_count: number;
  total_likes: number;
  following_count: number;
  total_posts: number;
}

const TikTokIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

type PlatformId = "tiktok" | "instagram" | "youtube";

const PLATFORMS = [
  {
    id: "tiktok" as PlatformId,
    name: "TikTok",
    icon: TikTokIcon,
    color: "bg-foreground text-background",
    profileUrl: (username: string) => `https://www.tiktok.com/@${username}`,
    description: "Connect your TikTok account to start auto-posting videos.",
    autoFetch: true,
  },
  {
    id: "instagram" as PlatformId,
    name: "Instagram",
    icon: Instagram,
    color: "bg-gradient-to-br from-purple-500 to-pink-500 text-white",
    profileUrl: (username: string) => `https://www.instagram.com/${username}`,
    description: "Link your Instagram to share Reels automatically.",
    autoFetch: false,
  },
  {
    id: "youtube" as PlatformId,
    name: "YouTube",
    icon: Youtube,
    color: "bg-red-600 text-white",
    profileUrl: (username: string) => `https://www.youtube.com/@${username}`,
    description: "Connect your YouTube channel to track subscribers & videos.",
    autoFetch: true,
  },
];

const formatNumber = (num: number) => {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
};

const fetchStatsFromEdge = async (platform: string, username: string) => {
  const { data, error } = await supabase.functions.invoke('fetch-social-stats', {
    body: { platform, username },
  });
  if (error) throw error;
  if (!data?.success) throw new Error(data?.error || 'Failed to fetch stats');
  return data.data as { followers: number; following: number; likes: number; posts: number };
};

// Instagram manual stats dialog
const InstagramStatsDialog = ({ 
  open, onOpenChange, onSave, initialData 
}: { 
  open: boolean; 
  onOpenChange: (o: boolean) => void; 
  onSave: (stats: { followers: number; following: number; posts: number }) => void;
  initialData?: { followers: number; following: number; posts: number };
}) => {
  const [followers, setFollowers] = useState(initialData?.followers?.toString() || "");
  const [following, setFollowing] = useState(initialData?.following?.toString() || "");
  const [posts, setPosts] = useState(initialData?.posts?.toString() || "");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Instagram Stats</DialogTitle>
          <DialogDescription>
            Instagram blocks automated stat fetching. Enter your current stats from your profile page.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-3 py-4">
          <div className="space-y-2">
            <Label>Followers</Label>
            <Input type="number" placeholder="718" value={followers} onChange={(e) => setFollowers(e.target.value)} min="0" />
          </div>
          <div className="space-y-2">
            <Label>Following</Label>
            <Input type="number" placeholder="181" value={following} onChange={(e) => setFollowing(e.target.value)} min="0" />
          </div>
          <div className="space-y-2">
            <Label>Posts</Label>
            <Input type="number" placeholder="4" value={posts} onChange={(e) => setPosts(e.target.value)} min="0" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => {
            onSave({
              followers: parseInt(followers) || 0,
              following: parseInt(following) || 0,
              posts: parseInt(posts) || 0,
            });
            onOpenChange(false);
          }}>Save Stats</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const SocialAccountsList = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectPlatform, setConnectPlatform] = useState<PlatformId | null>(null);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [igStatsAccount, setIgStatsAccount] = useState<SocialAccount | null>(null);

  useEffect(() => {
    if (user) fetchAccounts();
  }, [user]);

  const fetchAccounts = async () => {
    try {
      const { data, error } = await supabase
        .from("social_accounts")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setAccounts((data as any[]) || []);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      toast.error("Failed to load connected accounts");
    } finally {
      setLoading(false);
    }
  };

  const updateAccountStats = async (accountId: string, stats: { followers: number; following: number; likes: number; posts: number }) => {
    const { error } = await supabase
      .from("social_accounts")
      .update({
        followers_count: stats.followers,
        total_likes: stats.likes,
        following_count: stats.following,
        total_posts: stats.posts,
      } as any)
      .eq("id", accountId);
    if (error) throw error;
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId
          ? { ...a, followers_count: stats.followers, total_likes: stats.likes, following_count: stats.following, total_posts: stats.posts }
          : a
      )
    );
  };

  const handleConnect = async (platform: PlatformId, username: string) => {
    if (!user) return;
    try {
      let stats = { followers: 0, following: 0, likes: 0, posts: 0 };
      const platformConfig = PLATFORMS.find(p => p.id === platform);
      
      if (platformConfig?.autoFetch) {
        try {
          stats = await fetchStatsFromEdge(platform, username);
        } catch (e) {
          console.warn('Could not auto-fetch stats:', e);
        }
      }

      const { data: inserted, error } = await supabase
        .from("social_accounts")
        .insert({
          user_id: user.id,
          platform,
          account_name: username,
          account_id: username,
          is_connected: true,
          followers_count: stats.followers,
          total_likes: stats.likes,
          following_count: stats.following,
          total_posts: stats.posts,
        } as any)
        .select()
        .single();
      if (error) throw error;
      
      const platformName = PLATFORMS.find(p => p.id === platform)?.name || platform;
      const newAccount = inserted as any;
      setAccounts((prev) => [newAccount, ...prev]);
      toast.success(`${platformName} account connected!`);
      
      // If Instagram, prompt for manual stats since auto-fetch doesn't work
      if (platform === 'instagram') {
        setIgStatsAccount(newAccount);
      }
    } catch (error: any) {
      console.error("Error connecting account:", error);
      toast.error(error.message || "Failed to connect account");
    }
  };

  const handleRefreshStats = async (account: SocialAccount) => {
    if (account.platform === 'instagram') {
      setIgStatsAccount(account);
      return;
    }
    
    setRefreshingId(account.id);
    try {
      const stats = await fetchStatsFromEdge(account.platform, account.account_id);
      await updateAccountStats(account.id, stats);
      toast.success("Stats refreshed!");
    } catch (error: any) {
      console.error("Error refreshing stats:", error);
      toast.error("Failed to refresh stats. Try again later.");
    } finally {
      setRefreshingId(null);
    }
  };

  const handleIgStatsSave = async (stats: { followers: number; following: number; posts: number }) => {
    if (!igStatsAccount) return;
    try {
      await updateAccountStats(igStatsAccount.id, { ...stats, likes: 0 });
      toast.success("Instagram stats updated!");
    } catch (error) {
      toast.error("Failed to update stats");
    }
  };

  const handleDisconnect = async (accountId: string) => {
    try {
      const { error } = await supabase
        .from("social_accounts")
        .delete()
        .eq("id", accountId);
      if (error) throw error;
      setAccounts((prev) => prev.filter((a) => a.id !== accountId));
      toast.success("Account disconnected");
    } catch (error) {
      console.error("Error disconnecting:", error);
      toast.error("Failed to disconnect account");
    }
  };

  const connectedCount = accounts.filter((a) => a.is_connected).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Your Accounts</h2>
          <p className="text-sm text-muted-foreground">
            Connect your social media accounts to start posting
          </p>
        </div>
        <Badge variant="outline" className="text-sm px-3 py-1">
          <Link2 className="w-3.5 h-3.5 mr-1.5" />
          {connectedCount}/3 Connected
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {PLATFORMS.map((platform) => {
          const connected = accounts.find((a) => a.platform === platform.id && a.is_connected);
          const Icon = platform.icon;
          const isRefreshing = refreshingId === connected?.id;
          const isInstagram = platform.id === 'instagram';
          const isYouTube = platform.id === 'youtube';
          const isTikTok = platform.id === 'tiktok';

          return (
            <Card
              key={platform.id}
              className={`relative overflow-hidden transition-all ${
                connected
                  ? "border-primary/40 shadow-lg shadow-primary/5"
                  : "border-border hover:border-primary/20"
              }`}
            >
              {connected && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-purple-500 to-pink-500" />
              )}
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-xl ${platform.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  {connected ? (
                    <Badge className="bg-green-500/15 text-green-400 border-green-500/30 hover:bg-green-500/20">
                      Connected
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-muted-foreground">
                      Not connected
                    </Badge>
                  )}
                </div>

                <h3 className="text-lg font-semibold mb-1">{platform.name}</h3>

                {connected ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                      <Avatar className="h-10 w-10 border-2 border-primary/20">
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {connected.account_name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{connected.account_name}</p>
                        <p className="text-xs text-muted-foreground">@{connected.account_id}</p>
                      </div>
                    </div>

                    {/* Stats Row - YouTube: 2 cols (no Following), others: 3 cols */}
                    <div className={`grid gap-2 ${isYouTube ? 'grid-cols-2' : 'grid-cols-3'}`}>
                      <div className="flex flex-col items-center p-2 rounded-lg bg-muted/30">
                        <Users className="w-3.5 h-3.5 text-muted-foreground mb-1" />
                        <span className="text-sm font-semibold">{formatNumber(connected.followers_count || 0)}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {isYouTube ? 'Subscribers' : 'Followers'}
                        </span>
                      </div>
                      {!isYouTube && (
                        <div className="flex flex-col items-center p-2 rounded-lg bg-muted/30">
                          <UserPlus className="w-3.5 h-3.5 text-muted-foreground mb-1" />
                          <span className="text-sm font-semibold">{formatNumber(connected.following_count || 0)}</span>
                          <span className="text-[10px] text-muted-foreground">Following</span>
                        </div>
                      )}
                      <div className="flex flex-col items-center p-2 rounded-lg bg-muted/30">
                        {isTikTok ? (
                          <Heart className="w-3.5 h-3.5 text-muted-foreground mb-1" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-muted-foreground mb-1" />
                        )}
                        <span className="text-sm font-semibold">
                          {isTikTok ? formatNumber(connected.total_likes || 0) : formatNumber(connected.total_posts || 0)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {isTikTok ? 'Likes' : isYouTube ? 'Videos' : 'Posts'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleRefreshStats(connected)}
                          disabled={isRefreshing}
                        >
                          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                          {isInstagram
                            ? 'Update Manually'
                            : isRefreshing
                              ? 'Refreshing...'
                              : 'Refresh Stats'
                          }
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(platform.profileUrl(connected.account_id), "_blank")}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDisconnect(connected.id)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                      {isInstagram && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1 justify-center">
                          <Clock className="w-3 h-3" />
                          Live updates coming soon
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">{platform.description}</p>
                    <Button className="w-full" onClick={() => setConnectPlatform(platform.id)}>
                      <Plus className="w-4 h-4 mr-2" />
                      Connect {platform.name}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {connectPlatform && (
        <MockOAuthDialog
          open={!!connectPlatform}
          onOpenChange={(open) => !open && setConnectPlatform(null)}
          platform={connectPlatform}
          onConnect={(username) => handleConnect(connectPlatform, username)}
        />
      )}

      {igStatsAccount && (
        <InstagramStatsDialog
          open={!!igStatsAccount}
          onOpenChange={(open) => !open && setIgStatsAccount(null)}
          onSave={handleIgStatsSave}
          initialData={{
            followers: igStatsAccount.followers_count,
            following: igStatsAccount.following_count,
            posts: igStatsAccount.total_posts,
          }}
        />
      )}
    </div>
  );
};
