import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, User, Crown, CreditCard, Calendar, RefreshCw, Coins, Mail, Settings, History, Video, BarChart3, Instagram, Youtube, ChevronDown, ChevronUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DailyCreditsButton } from "@/components/DailyCreditsButton";
import { FeedbackRating } from "@/components/FeedbackRating";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { getCreditLimit, getTierDisplayName, getTierName, getNextUpgradeTier, PRICE_IDS, isEnterpriseTier, CREDIT_PACK } from "@/lib/constants";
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

export default function Profile() {
  const { user, subscriptionData, session, credits, refreshCredits, checkSubscription } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [creditHistory, setCreditHistory] = useState<any[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showFinalDeleteDialog, setShowFinalDeleteDialog] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [videoCount, setVideoCount] = useState(0);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [connectedPlatforms, setConnectedPlatforms] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchCreditHistory();
      fetchVideoCount();
      fetchConnectedPlatforms();
    }
  }, [user]);

  const fetchConnectedPlatforms = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("social_accounts")
      .select("platform")
      .eq("is_connected", true);
    setConnectedPlatforms((data || []).map((a: any) => a.platform));
  };

  const handleSocialConnect = (platform: string) => {
    if (connectedPlatforms.includes(platform)) {
      navigate("/connect-social");
    } else {
      navigate("/connect-social");
    }
  };

  const SocialConnectionButtons = () => (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Social Connections</Label>
      <Button
        variant="outline"
        className={`w-full justify-start ${connectedPlatforms.includes('instagram') ? 'border-green-500/30 text-green-400' : 'bg-muted/50 text-muted-foreground'}`}
        onClick={() => handleSocialConnect('instagram')}
      >
        <Instagram className="w-4 h-4 mr-2" />
        {connectedPlatforms.includes('instagram') ? 'Instagram Connected' : 'Connect Instagram'}
      </Button>
      <Button
        variant="outline"
        className={`w-full justify-start ${connectedPlatforms.includes('tiktok') ? 'border-green-500/30 text-green-400' : 'bg-muted/50 text-muted-foreground'}`}
        onClick={() => handleSocialConnect('tiktok')}
      >
        <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
        </svg>
        {connectedPlatforms.includes('tiktok') ? 'TikTok Connected' : 'Connect TikTok'}
      </Button>
      <Button
        variant="outline"
        className={`w-full justify-start ${connectedPlatforms.includes('youtube') ? 'border-green-500/30 text-green-400' : 'bg-muted/50 text-muted-foreground'}`}
        onClick={() => handleSocialConnect('youtube')}
      >
        <Youtube className="w-4 h-4 mr-2" />
        {connectedPlatforms.includes('youtube') ? 'YouTube Connected' : 'Connect YouTube'}
      </Button>
    </div>
  );

  const fetchVideoCount = async () => {
    if (!user) return;
    
    const { count, error } = await supabase
      .from("processed_videos")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);
    
    if (!error && count !== null) {
      setVideoCount(count);
    }
  };

  const fetchProfile = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error("Error fetching profile:", error);
    } else if (data) {
      setProfile(data);
      setDisplayName(data.display_name || "");
      setUsername(data.username || "");
    }
  };

  const fetchCreditHistory = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("credit_history")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      console.error("Error fetching credit history:", error);
    } else if (data) {
      setCreditHistory(data);
    }
  };

  const updateProfile = async () => {
    if (!user) return;

    const { error } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        display_name: displayName,
        username: username,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Success",
        description: "Profile updated successfully!",
      });
      setIsEditing(false);
      fetchProfile();
    }
  };

  const handleUpgrade = async (priceId?: string) => {
    if (!session) return;
    
    setLoading(true);
    try {
      // Use provided price ID or default to Pro
      const targetPriceId = priceId || PRICE_IDS.PRO;
      
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { price_id: targetPriceId },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to start checkout process. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpgradeToNextTier = () => {
    const currentTier = getTierName(subscriptionData?.product_id);
    const nextTier = getNextUpgradeTier(subscriptionData?.product_id);
    
    if (!nextTier) {
      toast({
        title: "Already at Top Tier",
        description: "You're already on the Enterprise plan!",
      });
      return;
    }
    
    // Navigate to pricing page for tier selection
    window.location.href = '/pricing';
  };

  const handleManageSubscription = async () => {
    if (!session) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('customer-portal', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to open customer portal. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 pt-32">
          <p className="text-center text-muted-foreground">Please log in to view your profile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 pt-32 pb-16">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Profile Settings
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage your account details and preferences
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Account Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Account Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">{user.email}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="created">Member Since</Label>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      {new Date(user.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <Separator />

                {isEditing ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="displayName">Display Name</Label>
                      <Input
                        id="displayName"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Your display name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Your username"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={updateProfile} size="sm">
                        Save Changes
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setIsEditing(false)}
                        size="sm"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <Label>Display Name</Label>
                      <p className="text-sm text-muted-foreground">
                        {profile?.display_name || "Not set"}
                      </p>
                    </div>
                    <div>
                      <Label>Username</Label>
                      <p className="text-sm text-muted-foreground">
                        {profile?.username || "Not set"}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setIsEditing(true)}
                      size="sm"
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Credits */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Coins className="w-5 h-5 text-primary" />
                  Credits
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                  <div>
                    <p className="font-medium">Available Credits</p>
                    <p className="text-sm text-muted-foreground">Use credits to generate viral video clips</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">
                      {isEnterpriseTier(subscriptionData?.product_id) ? '∞' : (profile?.credits ?? credits)}
                    </p>
                    <p className="text-xs text-muted-foreground">credits</p>
                  </div>
                </div>
                
                
                <DailyCreditsButton />
                
                <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border">
                  <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Credit Usage</h3>
                  <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                    <li>• Generate 0-30s clip: 2 credits</li>
                    <li>• Generate 30-60s clip: 4 credits</li>
                    <li>• Generate 60-90s clip: 6 credits</li>
                    <li>• Generate 90s+ clip: 10 credits</li>
                  </ul>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4 text-muted-foreground" />
                      <h3 className="font-medium">Credit History</h3>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        fetchCreditHistory();
                        toast({
                          title: "History Refreshed",
                          description: "Credit history has been updated.",
                        });
                      }}
                    >
                      <RefreshCw className="w-3 h-3" />
                    </Button>
                  </div>
                  {creditHistory.length > 0 ? (
                    <div className="space-y-2">
                      <div className="border rounded-lg overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Date</TableHead>
                              <TableHead>Description</TableHead>
                              <TableHead className="text-right">Credits</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {(historyExpanded ? creditHistory : creditHistory.slice(0, 3)).map((transaction) => (
                              <TableRow key={transaction.id}>
                                <TableCell className="text-sm">
                                  {new Date(transaction.created_at).toLocaleDateString()}
                                </TableCell>
                                <TableCell className="text-sm">
                                  {transaction.description}
                                </TableCell>
                                <TableCell className={`text-right text-sm font-medium ${
                                  transaction.amount > 0 ? 'text-green-600' : 'text-red-600'
                                }`}>
                                  {transaction.amount > 0 ? '+' : ''}{transaction.amount}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      {creditHistory.length > 3 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-muted-foreground hover:text-foreground"
                          onClick={() => setHistoryExpanded(!historyExpanded)}
                        >
                          {historyExpanded ? (
                            <>
                              <ChevronUp className="w-4 h-4 mr-2" />
                              Show Less
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-4 h-4 mr-2" />
                              Show All ({creditHistory.length} entries)
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="border rounded-lg p-6 text-center">
                      <History className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No credit history yet</p>
                      <p className="text-xs text-muted-foreground mt-1">History will appear when you generate clips</p>
                    </div>
                  )}
                </div>
                
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    refreshCredits();
                    toast({
                      title: "Credits Refreshed",
                      description: "Your credit balance has been updated.",
                    });
                  }}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh Credits
                </Button>
              </CardContent>
            </Card>

            {/* Stats & Connections */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Stats & Connections
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Analytics */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-muted/30 rounded-lg text-center">
                    <Video className="w-5 h-5 mx-auto mb-1 text-primary" />
                    <p className="text-xl font-bold">{videoCount}</p>
                    <p className="text-xs text-muted-foreground">Videos Created</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg text-center">
                    <Coins className="w-5 h-5 mx-auto mb-1 text-primary" />
                    <p className="text-xl font-bold">
                      {isEnterpriseTier(subscriptionData?.product_id) ? '∞' : (profile?.credits ?? credits)}
                    </p>
                    <p className="text-xs text-muted-foreground">Credits</p>
                  </div>
                </div>
                
                {/* Social Connections */}
                <SocialConnectionButtons />
              </CardContent>
            </Card>

            {/* Rate Your Experience */}
            <FeedbackRating userId={user.id} />

            {/* Subscription Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Crown className="w-5 h-5" />
                  Subscription Plan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Current Plan</span>
                  {subscriptionData?.subscribed ? (
                    <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                      <Crown className="w-3 h-3 mr-1" />
                      {getTierDisplayName(subscriptionData?.product_id)} Plan
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      <Crown className="w-3 h-3 mr-1" />
                      Free Tier
                    </Badge>
                  )}
                </div>

                 {subscriptionData?.subscribed ? (
                   <div className="space-y-2">
                     <div className="flex justify-between text-sm">
                       <span className="text-muted-foreground">Credits Remaining</span>
                       <span>{isEnterpriseTier(subscriptionData?.product_id) ? '∞' : credits} / {isEnterpriseTier(subscriptionData?.product_id) ? '∞' : getCreditLimit(subscriptionData?.product_id)}</span>
                     </div>
                     {!isEnterpriseTier(subscriptionData?.product_id) && (
                       <div className="w-full bg-secondary rounded-full h-2">
                         <div className="bg-primary h-2 rounded-full" style={{ width: `${Math.min((credits / getCreditLimit(subscriptionData?.product_id)) * 100, 100)}%` }}></div>
                       </div>
                     )}
                      <p className="text-sm text-muted-foreground">
                        {getTierDisplayName(subscriptionData?.product_id)} plan - {getTierName(subscriptionData?.product_id) === 'enterprise' ? 'Unlimited' : getCreditLimit(subscriptionData?.product_id)} credits/month
                        {(getTierName(subscriptionData?.product_id) === 'pro' || getTierName(subscriptionData?.product_id) === 'lifetime_pro') && ' + Transcribe & Analyze'}
                        {getTierName(subscriptionData?.product_id) === 'enterprise' && ' + All features'}
                      </p>
                     {subscriptionData.subscription_end && (
                       <p className="text-sm text-muted-foreground">
                         Next billing: {new Date(subscriptionData.subscription_end).toLocaleDateString()}
                       </p>
                     )}
                   </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Credits Remaining</span>
                      <span>{credits} / {getCreditLimit(null)}</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full" style={{ width: `${Math.min((credits / getCreditLimit(null)) * 100, 100)}%` }}></div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Limited credits for content generation
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  {subscriptionData?.subscribed ? (
                    <>
                      {/* Show Upgrade button if not on Enterprise */}
                      {getTierName(subscriptionData?.product_id) !== 'enterprise' && (
                        <Button 
                          className="w-full"
                          onClick={handleUpgradeToNextTier}
                          disabled={loading}
                        >
                          <Crown className="w-4 h-4 mr-2" />
                          {loading ? "Loading..." : "Upgrade Plan"}
                        </Button>
                      )}
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={handleManageSubscription}
                        disabled={loading}
                      >
                        <CreditCard className="w-4 h-4 mr-2" />
                        {loading ? "Loading..." : "Manage Subscription"}
                      </Button>
                    </>
                  ) : (
                    <Button 
                      className="w-full"
                      onClick={() => handleUpgrade()}
                      disabled={loading}
                    >
                      <CreditCard className="w-4 h-4 mr-2" />
                      {loading ? "Loading..." : "Upgrade to Pro - $12.99/month"}
                    </Button>
                  )}
                  
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => handleUpgrade(CREDIT_PACK.PRICE_ID)}
                    disabled={loading}
                  >
                    <Coins className="w-4 h-4 mr-2" />
                    {loading ? "Loading..." : "Refill 10 Credits — $0.99"}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      checkSubscription();
                      toast({
                        title: "Subscription Refreshed",
                        description: "Your subscription status has been updated.",
                      });
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh Status
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Account Settings */}
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Account Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.location.href = '/privacy-controls'}
                >
                  🔒 Privacy Controls
                </Button>
                <Button
                  variant="destructive"
                  className="w-full justify-start"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  🗑️ Delete My Account
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">⚠️ Delete Your ViralBot AI Account</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>This will permanently delete your account and all associated data including:</p>
              <ul className="list-disc list-inside text-sm">
                <li>All your videos and clips</li>
                <li>Your credits and credit history</li>
                <li>Subscription information</li>
                <li>Profile data</li>
              </ul>
              <p className="font-semibold text-destructive">This action cannot be undone.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                setShowDeleteDialog(false);
                setShowFinalDeleteDialog(true);
              }}
            >
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Final Delete Confirmation Dialog */}
      <AlertDialog open={showFinalDeleteDialog} onOpenChange={(open) => {
        setShowFinalDeleteDialog(open);
        if (!open) setDeleteConfirmText("");
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">Final Confirmation</AlertDialogTitle>
            <AlertDialogDescription>
              <p className="mb-4">Type <strong>DELETE</strong> below to confirm account deletion:</p>
              <Input 
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="uppercase"
              />
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteConfirmText("")}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deleteConfirmText !== "DELETE" || isDeleting}
              onClick={async () => {
                if (deleteConfirmText !== "DELETE" || !user) return;
                
                setIsDeleting(true);
                try {
                  // Call edge function to delete account (requires service role)
                  const { data, error } = await supabase.functions.invoke('delete-account', {
                    body: { user_id: user.id },
                  });
                  
                  if (error) throw error;
                  if (data?.error) throw new Error(data.error);
                  
                  toast({
                    title: "Account Deleted",
                    description: "Your ViralBot AI account has been permanently deleted.",
                  });
                  
                  // Sign out and redirect
                  await supabase.auth.signOut();
                  window.location.href = "/";
                } catch (error: any) {
                  console.error("Delete account error:", error);
                  toast({
                    title: "Deletion Failed",
                    description: "Failed to delete account. Please contact viralbotaihelp@gmail.com for assistance.",
                    variant: "destructive",
                  });
                  setIsDeleting(false);
                }
              }}
            >
              {isDeleting ? "Deleting..." : "Delete My Account Forever"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}