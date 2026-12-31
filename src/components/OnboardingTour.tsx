import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Video, 
  User, 
  ArrowRight, 
  ArrowLeft,
  X,
  Sparkles,
  Crown,
  Gift
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

interface OnboardingTourProps {
  userId: string;
  onComplete: () => void;
}

export const OnboardingTour = ({ userId, onComplete }: OnboardingTourProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  const steps: OnboardingStep[] = [
    {
      id: "welcome",
      title: "Welcome to ViralBot AI! 🎉",
      description: "You're about to discover the fastest way to create viral short-form content. Let's take a quick tour!",
      icon: <Sparkles className="w-10 h-10 text-primary" />,
    },
    {
      id: "starter-credits",
      title: "Your Free Starter Credits 🎁",
      description: "You start with 15 free credits! Each video costs 2-10 credits. Free users also get 5 bonus credits every day.",
      icon: <Gift className="w-10 h-10 text-green-500" />,
    },
    {
      id: "create-video",
      title: "Create Your First Video 🎬",
      description: "Upload any video and our AI will generate captions, suggest hashtags, craft descriptions, and recommend audio tracks.",
      icon: <Video className="w-10 h-10 text-primary" />,
    },
    {
      id: "bulk-upload",
      title: "Bulk Upload (Pro) ⚡",
      description: "Pro subscribers can process 3-15 videos at once! Upgrade anytime to unlock batch processing.",
      icon: <Crown className="w-10 h-10 text-amber-500" />,
    },
    {
      id: "profile",
      title: "Your Profile 👤",
      description: "Access your profile to update settings, view credit history, manage email preferences, and connect social accounts.",
      icon: <User className="w-10 h-10 text-primary" />,
    },
    {
      id: "ready",
      title: "You're All Set! 🚀",
      description: "That's everything! Click 'Start Creating' to generate your first viral clip. Happy creating!",
      icon: <Sparkles className="w-10 h-10 text-primary" />,
    },
  ];

  const ONBOARDING_COMPLETED_KEY = 'viralbot_onboarding_completed';

  const handleComplete = useCallback(async () => {
    try {
      localStorage.setItem(`${ONBOARDING_COMPLETED_KEY}_${userId}`, 'true');
      
      await supabase
        .from("profiles")
        .update({ onboarding_completed: true })
        .eq("id", userId);
      
      setIsVisible(false);
      onComplete();
    } catch (error) {
      console.error("Error completing onboarding:", error);
      setIsVisible(false);
      onComplete();
    }
  }, [userId, onComplete]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (!isVisible) return null;

  const currentStepData = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  return (
    <>
      {/* Backdrop overlay */}
      <div className="fixed inset-0 bg-background/90 backdrop-blur-md z-50" />
      
      {/* Carousel modal */}
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <Card className="w-full max-w-lg border-2 border-primary/20 shadow-2xl bg-card animate-in fade-in-0 zoom-in-95 duration-300">
          <CardContent className="p-8">
            {/* Close button */}
            <button
              onClick={handleComplete}
              className="absolute right-4 top-4 p-2 rounded-full hover:bg-muted transition-colors"
              aria-label="Skip tour"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
            
            {/* Icon and content */}
            <div className="flex flex-col items-center text-center">
              <div className="p-5 rounded-full bg-primary/10 mb-6">
                {currentStepData.icon}
              </div>
              
              <h2 className="text-2xl font-bold text-foreground mb-3">
                {currentStepData.title}
              </h2>
              
              <p className="text-muted-foreground leading-relaxed mb-8 max-w-sm">
                {currentStepData.description}
              </p>
              
              {/* Progress dots */}
              <div className="flex justify-center gap-2 mb-6">
                {steps.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentStep(index)}
                    className={`h-2 rounded-full transition-all ${
                      index === currentStep 
                        ? "bg-primary w-8" 
                        : index < currentStep 
                          ? "bg-primary/50 w-2" 
                          : "bg-muted w-2"
                    }`}
                    aria-label={`Go to step ${index + 1}`}
                  />
                ))}
              </div>
              
              {/* Navigation buttons */}
              <div className="flex gap-3 w-full max-w-xs">
                {!isFirstStep && (
                  <Button 
                    variant="outline" 
                    onClick={handlePrev}
                    className="flex-1"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                )}
                
                <Button 
                  variant="glow"
                  onClick={handleNext}
                  className={isFirstStep ? "w-full" : "flex-1"}
                >
                  {isLastStep ? "Start Creating!" : "Next"}
                  {!isLastStep && <ArrowRight className="w-4 h-4 ml-2" />}
                </Button>
              </div>
              
              {/* Skip link on first step */}
              {isFirstStep && (
                <button
                  onClick={handleComplete}
                  className="mt-4 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Skip tour
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
};
