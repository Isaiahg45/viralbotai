import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Heart, MessageCircle, Share2, TrendingUp, BarChart3, Loader2, Users, Lock, UserPlus, FileText } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar } from "recharts";

interface AccountWithStats {
  id: string;
  platform: string;
  account_name: string;
  followers_count: number;
  total_likes: number;
  following_count: number;
  total_posts: number;
}

const getPlatformLabel = (platform: string) => {
  if (platform === 'tiktok') return 'TikTok';
  if (platform === 'instagram') return 'Instagram';
  if (platform === 'youtube') return 'YouTube';
  return platform;
};

export const AnalyticsDashboard = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<AccountWithStats[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const { data, error } = await supabase
        .from("social_accounts")
        .select("id, platform, account_name, followers_count, total_likes, following_count, total_posts")
        .eq("is_connected", true);

      if (error) throw error;
      setAccounts((data as any[]) || []);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      toast.error("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  };

  const filtered = selectedAccount === "all"
    ? accounts
    : accounts.filter(a => a.id === selectedAccount);

  const totalFollowers = filtered.reduce((sum, a) => sum + (a.followers_count || 0), 0);
  const totalLikes = filtered.reduce((sum, a) => sum + (a.total_likes || 0), 0);
  const totalFollowing = filtered.reduce((sum, a) => sum + (a.following_count || 0), 0);
  const totalPosts = filtered.reduce((sum, a) => sum + (a.total_posts || 0), 0);

  const showingTikTok = filtered.some(a => a.platform === 'tiktok');
  const showingInstagram = filtered.some(a => a.platform === 'instagram');
  const showingYouTube = filtered.some(a => a.platform === 'youtube');
  const showingMultiple = [showingTikTok, showingInstagram, showingYouTube].filter(Boolean).length > 1;

  // Determine follower label
  const followerLabel = showingYouTube && !showingTikTok && !showingInstagram ? 'Subscribers' : 'Followers';
  const postsLabel = showingYouTube && !showingTikTok && !showingInstagram ? 'Total Videos' : 'Total Posts';

  const formatNumber = (num: number) => {
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
    return num.toLocaleString();
  };

  const ActiveStatCard = ({ title, value, icon: Icon }: { title: string; value: string; icon: React.ElementType }) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
          </div>
          <div className="p-3 rounded-lg bg-primary/10">
            <Icon className="w-5 h-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const ComingSoonStatCard = ({ title, icon: Icon }: { title: string; icon: React.ElementType }) => (
    <Card className="opacity-60">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1 text-muted-foreground">—</p>
            <Badge variant="secondary" className="mt-1 text-[10px] px-1.5 py-0">
              <Lock className="w-2.5 h-2.5 mr-0.5" />
              Coming Soon
            </Badge>
          </div>
          <div className="p-3 rounded-lg bg-muted">
            <Icon className="w-5 h-5 text-muted-foreground" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (accounts.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Connected Accounts</h3>
          <p className="text-muted-foreground">
            Connect your social media accounts to start tracking analytics.
          </p>
        </CardContent>
      </Card>
    );
  }

  const placeholderChartData = Array.from({ length: 7 }, (_, i) => ({
    name: `Day ${i + 1}`,
    views: Math.floor(Math.random() * 500) + 100,
    likes: Math.floor(Math.random() * 200) + 50,
    comments: Math.floor(Math.random() * 50) + 10,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Performance Overview</h2>
          <p className="text-sm text-muted-foreground">
            Track how your content is performing across platforms
          </p>
        </div>
        <Select value={selectedAccount} onValueChange={setSelectedAccount}>
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="Filter by account" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Accounts</SelectItem>
            {accounts.map((account) => (
              <SelectItem key={account.id} value={account.id}>
                {getPlatformLabel(account.platform)} — @{account.account_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <ActiveStatCard title={followerLabel} value={formatNumber(totalFollowers)} icon={Users} />
        <ActiveStatCard title="Following" value={formatNumber(totalFollowing)} icon={UserPlus} />
        {(showingTikTok || showingMultiple) && (
          <ActiveStatCard title="Total Likes" value={formatNumber(totalLikes)} icon={Heart} />
        )}
        {(showingInstagram || showingYouTube || showingMultiple) && (
          <ActiveStatCard title={postsLabel} value={formatNumber(totalPosts)} icon={FileText} />
        )}
        <ComingSoonStatCard title="Comments" icon={MessageCircle} />
        <ComingSoonStatCard title="Shares" icon={Share2} />
        <ComingSoonStatCard title="Avg. Engagement" icon={TrendingUp} />
      </div>

      {/* Charts — Coming Soon with blur overlay */}
      <div className="relative">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Views Over Time</CardTitle>
              <CardDescription>Daily view counts for your content</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={placeholderChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Line type="monotone" dataKey="views" stroke="hsl(var(--primary))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Engagement Breakdown</CardTitle>
              <CardDescription>Likes and comments comparison</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={placeholderChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Bar dataKey="likes" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="comments" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="absolute inset-0 backdrop-blur-sm bg-background/50 rounded-lg flex flex-col items-center justify-center">
          <Lock className="w-8 h-8 text-muted-foreground mb-3" />
          <h3 className="text-lg font-semibold">We're Building Something Great</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Detailed analytics charts are on the way — stay tuned!
          </p>
        </div>
      </div>
    </div>
  );
};
