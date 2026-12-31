import { useEffect, useState } from "react";
import { useSearchParams, Navigate } from "react-router-dom";
import { HeroSection } from "@/components/HeroSection";
import { DemoSection } from "@/components/DemoSection";
import { NicheSelector } from "@/components/NicheSelector";
import { WorkflowSection } from "@/components/WorkflowSection";
import { FeaturesSection } from "@/components/FeaturesSection";
import { CTASection } from "@/components/CTASection";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { ConsentBanner } from "@/components/ConsentBanner";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

const Index = () => {
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { user, loading, session } = useAuth();
  const [forceShow, setForceShow] = useState(false);

  // Safety timeout - if loading takes more than 3 seconds, show the page anyway
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        console.log('[Index] Loading timeout reached, forcing page display');
        setForceShow(true);
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [loading]);

  // Handle legacy email confirmation redirect (show welcome message)
  useEffect(() => {
    if (searchParams.get('confirmed') === 'true') {
      toast({
        title: "Welcome to ViralBot AI!",
        description: "Your account has been confirmed. You're now logged in and ready to create viral content!",
      });
      // Clean up the URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [searchParams, toast]);

  // Show loading state instead of black screen
  if (loading && !forceShow) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Simple auth gate for '/':
  // - Authenticated (user OR session exists): immediately redirect to /dashboard
  // - Not authenticated: show public landing page
  if (user || session) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navigation />
      <HeroSection />
      <DemoSection />
      <NicheSelector />
      <WorkflowSection />
      <FeaturesSection />
      <CTASection />
      <Footer />
      <ConsentBanner />
    </div>
  );
};

export default Index;
