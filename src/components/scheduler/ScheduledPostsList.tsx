import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { format, isPast, isFuture } from "date-fns";
import { Clock, Trash2, ExternalLink, CheckCircle, XCircle, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ScheduledPost {
  id: string;
  video_url: string;
  caption: string | null;
  hashtags: string[] | null;
  scheduled_at: string;
  posted_at: string | null;
  status: string;
  error_message: string | null;
  social_accounts?: {
    platform: string;
    account_name: string;
  };
}

export const ScheduledPostsList = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (user) {
      fetchPosts();
    }
  }, [user]);

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from("scheduled_posts")
        .select(`
          *,
          social_accounts (
            platform,
            account_name
          )
        `)
        .order("scheduled_at", { ascending: true });

      if (error) throw error;
      setPosts(data || []);
    } catch (error) {
      console.error("Error fetching posts:", error);
      toast.error("Failed to load scheduled posts");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPost = async (postId: string) => {
    try {
      const { error } = await supabase
        .from("scheduled_posts")
        .update({ status: "cancelled" })
        .eq("id", postId);

      if (error) throw error;
      
      setPosts(posts.map(p => p.id === postId ? { ...p, status: "cancelled" } : p));
      toast.success("Post cancelled");
    } catch (error) {
      console.error("Error cancelling post:", error);
      toast.error("Failed to cancel post");
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      const { error } = await supabase
        .from("scheduled_posts")
        .delete()
        .eq("id", postId);

      if (error) throw error;
      
      setPosts(posts.filter(p => p.id !== postId));
      toast.success("Post deleted");
    } catch (error) {
      console.error("Error deleting post:", error);
      toast.error("Failed to delete post");
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "posted":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />;
      case "processing":
        return <Loader2 className="w-4 h-4 text-primary animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      posted: "default",
      failed: "destructive",
      cancelled: "secondary",
      pending: "outline",
      scheduled: "outline",
      processing: "secondary"
    };
    
    return (
      <Badge variant={variants[status] || "outline"} className="capitalize">
        {status}
      </Badge>
    );
  };

  const filteredPosts = posts.filter(post => {
    if (filter === "all") return true;
    if (filter === "upcoming") return post.status === "scheduled" && isFuture(new Date(post.scheduled_at));
    if (filter === "posted") return post.status === "posted";
    if (filter === "failed") return post.status === "failed" || post.status === "cancelled";
    return true;
  });

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Scheduled Posts Queue</CardTitle>
        <CardDescription>
          Manage all your scheduled and posted content
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={filter} onValueChange={setFilter} className="mb-6">
          <TabsList>
            <TabsTrigger value="all">All ({posts.length})</TabsTrigger>
            <TabsTrigger value="upcoming">
              Upcoming ({posts.filter(p => p.status === "scheduled" && isFuture(new Date(p.scheduled_at))).length})
            </TabsTrigger>
            <TabsTrigger value="posted">
              Posted ({posts.filter(p => p.status === "posted").length})
            </TabsTrigger>
            <TabsTrigger value="failed">
              Failed ({posts.filter(p => p.status === "failed" || p.status === "cancelled").length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {filteredPosts.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No posts found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                className="flex items-start gap-4 p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted">
                  {getStatusIcon(post.status)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="capitalize">
                      {post.social_accounts?.platform}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      @{post.social_accounts?.account_name}
                    </span>
                    {getStatusBadge(post.status)}
                  </div>
                  
                  {post.caption && (
                    <p className="text-sm mb-2 line-clamp-2">{post.caption}</p>
                  )}
                  
                  {post.hashtags && post.hashtags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {post.hashtags.slice(0, 5).map((tag, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {post.hashtags.length > 5 && (
                        <Badge variant="secondary" className="text-xs">
                          +{post.hashtags.length - 5} more
                        </Badge>
                      )}
                    </div>
                  )}
                  
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {post.status === "posted" && post.posted_at
                        ? `Posted ${format(new Date(post.posted_at), "MMM d, yyyy 'at' h:mm a")}`
                        : `Scheduled for ${format(new Date(post.scheduled_at), "MMM d, yyyy 'at' h:mm a")}`
                      }
                    </span>
                  </div>
                  
                  {post.error_message && (
                    <p className="text-sm text-destructive mt-2">
                      Error: {post.error_message}
                    </p>
                  )}
                </div>
                
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" asChild>
                    <a href={post.video_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                  
                  {post.status === "scheduled" && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Cancel this post?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will cancel the scheduled post. You can delete it afterward if needed.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep it</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleCancelPost(post.id)}>
                            Cancel post
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  
                  {(post.status === "cancelled" || post.status === "failed") && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this post?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeletePost(post.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
