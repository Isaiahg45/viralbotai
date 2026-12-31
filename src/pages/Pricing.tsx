import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Crown, Loader2, X, AlertTriangle, Coins } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { getTierName, VIDEO_LIMITS, PRICE_IDS, ANNUAL_PRICE_IDS, CREDIT_LIMITS, PRODUCT_IDS, CREDIT_PACK } from "@/lib/constants";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

// Monthly prices in cents
const MONTHLY_PRICES = {
  PRO: 1299,
  ENTERPRISE: 5999,
};

// Annual prices in cents (with discount)
const ANNUAL_PRICES = {
  PRO: 11988,      // $9.99/month billed annually
  ENTERPRISE: 59988, // $49.99/month billed annually
};

const Pricing = () => {
  const { user, session, subscriptionData, checkSubscription, refreshCredits } = useAuth();
  const [loading, setLoading] = useState<string | null>(null);
  const [isAnnual, setIsAnnual] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'true') {
      toast({
        title: "Payment Successful!",
        description: "Your subscription has been activated.",
      });
      window.history.replaceState({}, '', '/pricing');
      setTimeout(() => {
        checkSubscription();
      }, 2000);
    } else if (urlParams.get('credits_success') === 'true') {
      toast({
        title: "Credits Purchased!",
        description: "Your 10 credits will show up in a few seconds.",
      });
      window.history.replaceState({}, '', '/pricing');
      setTimeout(async () => {
        await checkSubscription(); // adds the credits
        await refreshCredits();
      }, 2000);
    } else if (urlParams.get('canceled') === 'true') {
      toast({
        title: "Payment Canceled",
        description: "You can complete your purchase anytime.",
        variant: "destructive",
      });
      window.history.replaceState({}, '', '/pricing');
    }
  }, [checkSubscription, toast]);

  // Check if user has an active subscription (any paid plan)
  const hasActiveSubscription = subscriptionData?.subscribed && subscriptionData?.product_id;

  const handleSubscribe = async (priceId: string, planName: string) => {
    if (!user) {
      navigate("/auth");
      return;
    }

    setLoading(priceId);
    try {
      // Lifetime plans always use checkout (one-time payment), never upgrade
      const isLifetimePurchase = priceId === PRICE_IDS.LIFETIME_PRO;

      if (hasActiveSubscription && !isLifetimePurchase) {
        // If user already has a subscription, use upgrade endpoint
        const { data, error } = await supabase.functions.invoke('upgrade-subscription', {
          body: { price_id: priceId },
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
          },
        });

        if (error) throw error;

        if (data?.success) {
          toast({
            title: data.is_upgrade ? "Plan Upgraded!" : "Plan Changed!",
            description: data.message,
          });
          // Refresh subscription status
          setTimeout(() => {
            checkSubscription();
          }, 1000);
        } else if (data?.error) {
          throw new Error(data.error);
        }
      } else {
        // New subscription or lifetime purchase - use checkout
        const { data, error } = await supabase.functions.invoke('create-checkout', {
          body: { price_id: priceId },
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
          },
        });

        if (error) throw error;

        if (data?.url) {
          window.open(data.url, '_blank');
        }
      }
    } catch (error) {
      console.error('Error with subscription:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to process subscription. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(null);
    }
  };

  const handleManageSubscription = async () => {
    if (!user) return;

    setLoading('manage');
    try {
      const { data, error } = await supabase.functions.invoke('customer-portal', {
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
      });

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (error) {
      console.error('Error opening customer portal:', error);
      toast({
        title: "Error", 
        description: "Failed to open subscription management. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(null);
    }
  };

  const currentTier = getTierName(subscriptionData?.subscribed ? subscriptionData?.product_id : null);
  const isFree = !subscriptionData?.subscribed || currentTier === 'free';
  const isPro = currentTier === 'pro';
  const isEnterprise = currentTier === 'enterprise';

  // Get the appropriate price ID based on billing cycle
  const getPriceId = (tier: 'pro' | 'enterprise') => {
    const priceIds = isAnnual ? ANNUAL_PRICE_IDS : PRICE_IDS;
    return priceIds[tier.toUpperCase() as keyof typeof priceIds];
  };

  // Format price for display
  const formatPrice = (tier: 'pro' | 'enterprise') => {
    const prices = isAnnual ? ANNUAL_PRICES : MONTHLY_PRICES;
    const price = prices[tier.toUpperCase() as keyof typeof prices];
    return (price / 100).toFixed(2);
  };

  // Get button text based on current plan and target plan
  const getButtonText = (targetTier: 'pro' | 'enterprise', priceId: string) => {
    if (loading === priceId) {
      return <Loader2 className="w-4 h-4 animate-spin" />;
    }
    
    const tierOrder = { free: 0, pro: 1, lifetime_pro: 1, enterprise: 2 };
    const currentOrder = tierOrder[currentTier];
    const targetOrder = tierOrder[targetTier];
    
    if (currentOrder < targetOrder) {
      return hasActiveSubscription ? `Upgrade to ${targetTier.charAt(0).toUpperCase() + targetTier.slice(1)}` : `Get ${targetTier.charAt(0).toUpperCase() + targetTier.slice(1)}`;
    } else if (currentOrder > targetOrder) {
      return `Downgrade to ${targetTier.charAt(0).toUpperCase() + targetTier.slice(1)}`;
    }
    return 'Current Plan';
  };

  // Calculate savings percentage
  const getSavings = (tier: 'pro' | 'enterprise') => {
    const monthly = MONTHLY_PRICES[tier.toUpperCase() as keyof typeof MONTHLY_PRICES] * 12;
    const annual = ANNUAL_PRICES[tier.toUpperCase() as keyof typeof ANNUAL_PRICES];
    const savings = Math.round(((monthly - annual) / monthly) * 100);
    return savings;
  };
  
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl lg:text-6xl font-bold mb-6">
              Simple, Transparent <span className="bg-gradient-hero bg-clip-text text-transparent">Pricing</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Choose the plan that works best for your content creation needs.
            </p>
            
            {/* Billing Toggle */}
            <div className="flex items-center justify-center gap-4">
              <span className={`text-sm font-medium ${!isAnnual ? 'text-foreground' : 'text-muted-foreground'}`}>
                Monthly
              </span>
              <Switch
                checked={isAnnual}
                onCheckedChange={setIsAnnual}
                className="data-[state=checked]:bg-primary"
              />
              <span className={`text-sm font-medium ${isAnnual ? 'text-foreground' : 'text-muted-foreground'}`}>
                Annual
              </span>
              {isAnnual && (
                <span className="bg-primary/20 text-primary text-xs font-semibold px-2 py-1 rounded-full">
                  Save up to 20%
                </span>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {/* FREE TIER */}
            <Card className={`border-2 relative ${isFree ? 'border-primary bg-primary/5' : ''}`}>
              {isFree && user && (
                <div className="absolute -top-[7px] left-1/2 transform -translate-x-1/2 z-10">
                  <span className="bg-primary text-primary-foreground px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 whitespace-nowrap">
                    <Crown className="w-2.5 h-2.5" />
                    Your Plan
                  </span>
                </div>
              )}
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base">🆓 Free</CardTitle>
                <CardDescription className="text-xs">Perfect for testing</CardDescription>
                <div className="text-2xl font-bold">$0<span className="text-xs font-normal">/mo</span></div>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>15 credits first month, then 5/mo</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Basic clip generation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Basic hashtag suggestions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Store up to {VIDEO_LIMITS.FREE} videos</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <X className="w-4 h-4" />
                    <span>No transcription analysis</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <X className="w-4 h-4" />
                    <span>No monthly rollover</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <X className="w-4 h-4" />
                    <span>ViralBot AI watermark</span>
                  </div>
                </div>
                {isFree && user ? (
                  <div className="space-y-2">
                    <Button className="w-full" variant="outline" disabled>
                      Current Plan
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => handleSubscribe(CREDIT_PACK.PRICE_ID, 'credits')}
                      disabled={loading === CREDIT_PACK.PRICE_ID}
                    >
                      {loading === CREDIT_PACK.PRICE_ID ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Coins className="w-3 h-3 mr-1" />}
                      Refill 10 Credits — $0.99
                    </Button>
                  </div>
                ) : !user ? (
                  <Button className="w-full" variant="outline" onClick={() => navigate("/auth")}>
                    Get Started
                  </Button>
                ) : hasActiveSubscription ? (
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={handleManageSubscription}
                    disabled={loading === 'manage'}
                  >
                    {loading === 'manage' ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Downgrade via Portal
                  </Button>
                ) : null}
              </CardContent>
            </Card>

            {/* PRO TIER */}
            <Card className={`border-2 relative ${isPro ? 'border-primary bg-primary/5' : 'border-primary'}`}>
              {!isPro && (
                <div className="absolute -top-[7px] left-1/2 transform -translate-x-1/2 z-10">
                  <span className="bg-primary text-primary-foreground px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap">
                    ⭐ Most Popular
                  </span>
                </div>
              )}
              {isPro && (
                <div className="absolute -top-[7px] left-1/2 transform -translate-x-1/2 z-10">
                  <span className="bg-primary text-primary-foreground px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 whitespace-nowrap">
                    <Crown className="w-2.5 h-2.5" /> Your Plan
                  </span>
                </div>
              )}
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base">💎 Pro</CardTitle>
                <CardDescription className="text-xs">For creators posting 3x/day</CardDescription>
                {isAnnual ? (
                  <>
                    <div className="text-2xl font-bold">
                      $9.99<span className="text-xs font-normal">/mo</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      ${formatPrice('pro')}/yr • Save {getSavings('pro')}%
                    </div>
                  </>
                ) : (
                  <div className="text-2xl font-bold">
                    ${formatPrice('pro')}
                    <span className="text-xs font-normal">/mo</span>
                  </div>
                )}
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span className="font-semibold">{CREDIT_LIMITS.PRO} credits per month</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>All core features</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Transcribe & Analyze</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Hashtag optimization (up to 30)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                     <span>Connect Social Media</span>
                   </div>
                   <div className="flex items-center gap-2">
                     <Check className="w-4 h-4 text-primary" />
                     <span>Bulk Upload (up to 15 videos)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>No watermark</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Store up to {VIDEO_LIMITS.PRO} videos</span>
                  </div>
                </div>
                {isPro ? (
                  <Button 
                    className="w-full" 
                    variant="outline" 
                    onClick={handleManageSubscription}
                    disabled={loading === 'manage'}
                  >
                    {loading === 'manage' ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Manage Subscription
                  </Button>
                ) : (
                  <Button 
                    className="w-full" 
                    variant="glow"
                    onClick={() => handleSubscribe(getPriceId('pro'), 'Pro')}
                    disabled={loading === getPriceId('pro')}
                  >
                    {loading === getPriceId('pro') ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {getButtonText('pro', getPriceId('pro'))}
                  </Button>
                )}
              </CardContent>
            </Card>



            {/* ENTERPRISE TIER */}
            <Card className={`border-2 relative ${isEnterprise ? 'border-primary bg-primary/5' : ''}`}>
              {isEnterprise && (
                <div className="absolute -top-[7px] left-1/2 transform -translate-x-1/2 z-10">
                  <span className="bg-primary text-primary-foreground px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 whitespace-nowrap">
                    <Crown className="w-2.5 h-2.5" />
                    Your Plan
                  </span>
                </div>
              )}
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base">🏢 Enterprise</CardTitle>
                <CardDescription className="text-xs">For agencies & power users</CardDescription>
                {isAnnual ? (
                  <>
                    <div className="text-2xl font-bold">
                      $49.99<span className="text-xs font-normal">/mo</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      ${formatPrice('enterprise')}/yr • Save {getSavings('enterprise')}%
                    </div>
                  </>
                ) : (
                  <div className="text-2xl font-bold">
                    ${formatPrice('enterprise')}
                    <span className="text-xs font-normal">/mo</span>
                  </div>
                )}
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span className="font-semibold">Unlimited credits</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Everything in Pro</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Dedicated support</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>API access</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Team collaboration features</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Custom integrations</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Store up to {VIDEO_LIMITS.ENTERPRISE} videos</span>
                  </div>
                </div>
                {isEnterprise ? (
                  <Button 
                    className="w-full" 
                    variant="outline" 
                    onClick={handleManageSubscription}
                    disabled={loading === 'manage'}
                  >
                    {loading === 'manage' ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Manage Subscription
                  </Button>
                ) : (
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={() => handleSubscribe(getPriceId('enterprise'), 'Enterprise')}
                    disabled={loading === getPriceId('enterprise')}
                  >
                    {loading === getPriceId('enterprise') ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {getButtonText('enterprise', getPriceId('enterprise'))}
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {hasActiveSubscription && (
            <div className="mt-8 text-center">
              <Button 
                variant="outline" 
                onClick={handleManageSubscription}
                disabled={loading === 'manage'}
              >
                {loading === 'manage' ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Manage Your Subscription
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Pricing;
