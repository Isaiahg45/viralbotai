import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Gift, Coins } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export const DailyCreditsButton = () => {
  const { canReceiveMonthlyCredits, claimMonthlyCredits, user, subscriptionData } = useAuth();
  const [canClaim, setCanClaim] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const checkEligibility = async () => {
      if (user && !subscriptionData?.subscribed) {
        const eligible = await canReceiveMonthlyCredits();
        setCanClaim(eligible);
      }
    };

    checkEligibility();
  }, [user, subscriptionData, canReceiveMonthlyCredits]);

  const handleClaimCredits = async () => {
    setLoading(true);
    try {
      const success = await claimMonthlyCredits();
      if (success) {
        toast({
          title: "Monthly Credits Claimed!",
          description: "You've received your free credits for this month.",
          duration: 5000,
        });
        setCanClaim(false);
      } else {
        toast({
          title: "Credits Not Available",
          description: "You've already claimed your monthly credits or you have an active subscription.",
          variant: "destructive",
          duration: 5000,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to claim monthly credits. Please try again.",
        variant: "destructive",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Don't show the button if user is subscribed or can't claim
  if (!user || subscriptionData?.subscribed || !canClaim) {
    return null;
  }

  return (
    <Button
      onClick={handleClaimCredits}
      disabled={loading}
      variant="outline"
      className="w-full bg-gradient-to-r from-green-50 to-blue-50 border-green-200 hover:from-green-100 hover:to-blue-100"
    >
      <Gift className="w-4 h-4 mr-2 text-green-600" />
      {loading ? "Claiming..." : "Claim Monthly Credits"}
      <Coins className="w-4 h-4 ml-2 text-yellow-600" />
    </Button>
  );
};