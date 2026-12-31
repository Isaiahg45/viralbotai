import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { format, isSameDay } from "date-fns";
import { Plus, Clock, Video } from "lucide-react";

interface ScheduledPost {
  id: string;
  video_url: string;
  caption: string | null;
  hashtags: string[] | null;
  scheduled_at: string;
  status: string;
  social_account_id: string;
  social_accounts?: {
    platform: string;
    account_name: string;
  };
}

interface SocialAccount {
  id: string;
  platform: string;
  account_name: string;
}

export const ScheduleCalendar = () => {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const [newPost, setNewPost] = useState({
    videoUrl: "",
    caption: "",
    hashtags: "",
    accountId: "",
    scheduledTime: "12:00"
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [postsRes, accountsRes] = await Promise.all([
        supabase
          .from("scheduled_posts")
          .select(`
            *,
            social_accounts (
              platform,
              account_name
            )
          `)
          .order("scheduled_at", { ascending: true }),
        supabase
          .from("social_accounts")
          .select("id, platform, account_name")
          .eq("is_connected", true)
      ]);

      if (postsRes.error) throw postsRes.error;
      if (accountsRes.error) throw accountsRes.error;

      setScheduledPosts(postsRes.data || []);
      setAccounts(accountsRes.data || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load schedule data");
    } finally {
      setLoading(false);
    }
  };

  const handleSchedulePost = async () => {
    if (!selectedDate || !newPost.accountId || !newPost.videoUrl) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSubmitting(true);
    try {
      const scheduledAt = new Date(selectedDate);
      const [hours, minutes] = newPost.scheduledTime.split(":");
      scheduledAt.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      const hashtags = newPost.hashtags
        .split(/[,\s]+/)
        .filter(tag => tag.startsWith("#") || tag.length > 0)
        .map(tag => tag.startsWith("#") ? tag : `#${tag}`)
        .filter(tag => tag.length > 1);

      const { error } = await supabase
        .from("scheduled_posts")
        .insert({
          user_id: user?.id,
          social_account_id: newPost.accountId,
          video_url: newPost.videoUrl,
          caption: newPost.caption || null,
          hashtags: hashtags.length > 0 ? hashtags : null,
          scheduled_at: scheduledAt.toISOString(),
          status: "scheduled"
        });

      if (error) throw error;

      toast.success("Post scheduled successfully!");
      setDialogOpen(false);
      setNewPost({ videoUrl: "", caption: "", hashtags: "", accountId: "", scheduledTime: "12:00" });
      fetchData();
    } catch (error) {
      console.error("Error scheduling post:", error);
      toast.error("Failed to schedule post");
    } finally {
      setSubmitting(false);
    }
  };

  const getPostsForDate = (date: Date) => {
    return scheduledPosts.filter(post => 
      isSameDay(new Date(post.scheduled_at), date)
    );
  };

  const getDatesWithPosts = () => {
    return scheduledPosts.map(post => new Date(post.scheduled_at));
  };

  const selectedDatePosts = selectedDate ? getPostsForDate(selectedDate) : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[350px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Calendar</CardTitle>
          <CardDescription>Select a date to view or schedule posts</CardDescription>
        </CardHeader>
        <CardContent>
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            className="rounded-md border"
            modifiers={{
              hasPost: getDatesWithPosts()
            }}
            modifiersStyles={{
              hasPost: { 
                backgroundColor: "hsl(var(--primary) / 0.2)",
                borderRadius: "50%"
              }
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>
              {selectedDate ? format(selectedDate, "MMMM d, yyyy") : "Select a date"}
            </CardTitle>
            <CardDescription>
              {selectedDatePosts.length} post{selectedDatePosts.length !== 1 ? 's' : ''} scheduled
            </CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!selectedDate || accounts.length === 0}>
                <Plus className="w-4 h-4 mr-2" />
                Schedule Post
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Schedule a Post</DialogTitle>
                <DialogDescription>
                  Schedule a video to be posted on {selectedDate ? format(selectedDate, "MMMM d, yyyy") : "the selected date"}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="account">Platform Account</Label>
                  <Select
                    value={newPost.accountId}
                    onValueChange={(value) => setNewPost({ ...newPost, accountId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.platform} - {account.account_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="videoUrl">Video URL</Label>
                  <Input
                    id="videoUrl"
                    placeholder="https://example.com/video.mp4"
                    value={newPost.videoUrl}
                    onChange={(e) => setNewPost({ ...newPost, videoUrl: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="time">Time</Label>
                  <Input
                    id="time"
                    type="time"
                    value={newPost.scheduledTime}
                    onChange={(e) => setNewPost({ ...newPost, scheduledTime: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="caption">Caption</Label>
                  <Textarea
                    id="caption"
                    placeholder="Write your caption..."
                    value={newPost.caption}
                    onChange={(e) => setNewPost({ ...newPost, caption: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="hashtags">Hashtags</Label>
                  <Input
                    id="hashtags"
                    placeholder="#viral #trending #fyp"
                    value={newPost.hashtags}
                    onChange={(e) => setNewPost({ ...newPost, hashtags: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSchedulePost} disabled={submitting}>
                  {submitting ? "Scheduling..." : "Schedule"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {accounts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Connect a social media account first to start scheduling posts.</p>
            </div>
          ) : selectedDatePosts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No posts scheduled for this date.</p>
              <p className="text-sm mt-1">Click "Schedule Post" to add one.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedDatePosts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-start gap-4 p-4 rounded-lg border bg-card"
                >
                  <div className="p-2 rounded-lg bg-muted">
                    <Video className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="capitalize">
                        {post.social_accounts?.platform}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        @{post.social_accounts?.account_name}
                      </span>
                    </div>
                    {post.caption && (
                      <p className="text-sm line-clamp-2 mb-2">{post.caption}</p>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {format(new Date(post.scheduled_at), "h:mm a")}
                      <Badge 
                        variant={post.status === "posted" ? "default" : "secondary"}
                        className="ml-auto"
                      >
                        {post.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
