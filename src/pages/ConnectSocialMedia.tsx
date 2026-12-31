import { useState, useEffect } from "react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { SocialAccountsList } from "@/components/social/SocialAccountsList";
import { AnalyticsDashboard } from "@/components/scheduler/AnalyticsDashboard";
import { ContentAdvisor } from "@/components/social/ContentAdvisor";
import { Link2, BarChart3, Send, Rocket, Calendar, Clock, Zap, Lock, Loader2 } from "lucide-react";

const ConnectSocialMedia = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isPro, setIsPro] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) checkAccess();
  }, [user]);

  const checkAccess = async () => {
    if (!user) return;
    try {
      const [subRes, roleRes] = await Promise.all([
        supabase
          .from("subscription_data")
          .select("subscribed, product_id")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase.rpc("is_admin"),
      ]);

      const admin = roleRes.data === true;
      setIsAdmin(admin);
      setIsPro(admin || subRes.data?.subscribed === true);
    } catch {
      setIsPro(false);
    }
  };

  if (isPro === null) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navigation />

      <main className="flex-1 pt-24 pb-12 px-4 max-w-6xl mx-auto w-full">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-cyan-400 to-sky-400 bg-clip-text text-transparent">Connect Social Media</h1>
            <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-primary-foreground border-0 text-xs font-semibold">
              PRO
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Link your accounts, track analytics, and get AI-powered content recommendations.
          </p>
        </div>

        {/* Pro Gate */}
        {!isPro ? (
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-background/60 backdrop-blur-sm z-10 flex items-center justify-center">
              <div className="text-center max-w-md px-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary via-purple-500 to-pink-500 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-primary/30">
                  <Lock className="w-7 h-7 text-primary-foreground" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Pro Feature</h2>
                <p className="text-muted-foreground mb-6">
                  Upgrade to Pro to connect your social media accounts, view analytics, and get AI posting recommendations.
                </p>
                <Button
                  size="lg"
                  onClick={() => navigate("/pricing")}
                  className="bg-gradient-to-r from-primary via-purple-500 to-pink-500 hover:opacity-90 shadow-lg shadow-primary/30"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Upgrade to Pro
                </Button>
              </div>
            </div>
            {/* Blurred preview behind gate */}
            <CardContent className="py-24 filter blur-sm pointer-events-none">
              <div className="grid gap-4 md:grid-cols-2 max-w-2xl mx-auto">
                <div className="h-48 rounded-xl bg-muted/50" />
                <div className="h-48 rounded-xl bg-muted/50" />
              </div>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="accounts" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 max-w-md">
              <TabsTrigger value="accounts" className="flex items-center gap-2">
                <Link2 className="w-4 h-4" />
                Accounts
              </TabsTrigger>
              <TabsTrigger value="analytics" className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="autopost" className="flex items-center gap-2">
                <Send className="w-4 h-4" />
                Auto-Post
              </TabsTrigger>
            </TabsList>

            <TabsContent value="accounts">
              <SocialAccountsList />
            </TabsContent>

            <TabsContent value="analytics" className="space-y-8">
              <AnalyticsDashboard />
              <ContentAdvisor />
            </TabsContent>

            <TabsContent value="autopost">
              <Card className="border-2 border-primary/20 bg-gradient-to-br from-card via-secondary/20 to-card">
                <CardContent className="pt-12 pb-10 px-8 text-center">
                  <div className="relative mx-auto w-24 h-24 mb-8">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary via-purple-500 to-pink-500 rounded-full blur-xl opacity-40 animate-pulse" />
                    <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-primary via-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-primary/30">
                      <Rocket className="w-10 h-10 text-primary-foreground" />
                    </div>
                  </div>
                  <h2 className="text-3xl font-bold bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">
                    Auto-Post Coming Soon
                  </h2>
                  <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
                    Schedule and auto-post your videos directly to TikTok and Instagram — all from one place.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-primary" />
                      <span>Schedule posts</span>
                    </div>
                    <div className="hidden sm:block w-1 h-1 bg-muted-foreground/30 rounded-full" />
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-purple-400" />
                      <span>Auto-post at optimal times</span>
                    </div>
                    <div className="hidden sm:block w-1 h-1 bg-muted-foreground/30 rounded-full" />
                    <div className="flex items-center gap-2">
                      <Send className="w-4 h-4 text-pink-400" />
                      <span>Queue management</span>
                    </div>
                  </div>
                  <p className="mt-8 text-xs text-muted-foreground/70">
                    Stay tuned for updates!
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ConnectSocialMedia;
