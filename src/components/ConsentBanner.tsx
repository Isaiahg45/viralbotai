import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const ConsentBanner = () => {
  const [isVisible, setIsVisible] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user has already consented
    const hasConsented = localStorage.getItem("cookie-consent");
    if (!hasConsented) {
      setIsVisible(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("cookie-consent", "true");
    setIsVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem("cookie-consent", "false");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 animate-in slide-in-from-bottom-5">
      <Card className="max-w-4xl mx-auto p-6 bg-card border-2 border-primary/20 shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
          <div className="flex items-start gap-3 flex-1">
            <Shield className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
            <div className="space-y-2">
              <h3 className="font-semibold text-foreground">Privacy & Data Protection</h3>
              <p className="text-sm text-muted-foreground">
                We use essential cookies and store your data securely to provide our AI video generation service. 
                Your privacy matters to us. By continuing, you agree to our data practices as described in our{" "}
                <button 
                  onClick={() => navigate("/privacy-policy")}
                  className="underline hover:text-primary"
                >
                  Privacy Policy
                </button>
                {" "}and{" "}
                <button 
                  onClick={() => navigate("/cookie-policy")}
                  className="underline hover:text-primary"
                >
                  Cookie Policy
                </button>
                .
              </p>
              <p className="text-xs text-muted-foreground">
                GDPR & CCPA compliant. You have the right to access, modify, or delete your data at any time.
              </p>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button onClick={handleAccept} size="sm" className="whitespace-nowrap">
              Accept
            </Button>
            <Button onClick={handleDecline} variant="outline" size="sm" className="whitespace-nowrap">
              Decline
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
