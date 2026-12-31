import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Play, Sparkles, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

export const CTASection = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleCreateFirstVideo = () => {
    navigate("/create-video");
  };

  const handlePrivacyPolicy = () => {
    console.log("Privacy Policy clicked");
    navigate("/privacy-policy");
  };

  const handleTermsOfService = () => {
    console.log("Terms of Service clicked");
    navigate("/terms-of-service");
  };

  return (
    <section className="py-20 px-4 relative">
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary-glow/5 to-primary/5"></div>
      
      <div className="max-w-4xl mx-auto relative z-10">
        <Card className="p-8 lg:p-12 bg-gradient-to-br from-card/50 to-card/30 backdrop-blur-sm border-primary/20">
          <div className="text-center">
            <div className="mb-6">
              <Sparkles className="w-16 h-16 mx-auto text-primary mb-4" />
              <h2 className="text-4xl lg:text-5xl font-bold mb-4">
                Ready to Create Your First <span className="bg-gradient-primary bg-clip-text text-transparent">Viral</span> <span className="text-white">Video</span>?
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Join creators who are already making money with ViralBot AI clips. 
                Start your journey to viral success today - for completely free.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
            <Button variant="glow" size="lg" className="text-lg px-8 py-4" onClick={handleCreateFirstVideo}>
              <Play className="w-5 h-5 mr-2" />
              Create Your First Video
            </Button>
            </div>

            <div className="grid sm:grid-cols-3 gap-6 text-center">
              <div>
                <div className="text-3xl font-bold text-primary mb-2">AI</div>
                <div className="text-sm text-muted-foreground">Powered Creation</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary mb-2">Fast</div>
                <div className="text-sm text-muted-foreground">Video Generation</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary mb-2">Free</div>
                <div className="text-sm text-muted-foreground">To Get Started</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
      
      {/* Footer */}
      <div className="max-w-4xl mx-auto text-center mt-12 pt-8 border-t border-border/50 relative z-20">
        <div className="flex flex-col sm:flex-row justify-center items-center gap-4 text-muted-foreground text-sm">
          <span>© ViralBotAI. All rights reserved.</span>
          <div className="flex gap-4">
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-muted-foreground hover:text-primary cursor-pointer"
              onClick={handlePrivacyPolicy}
              type="button"
            >
              Privacy Policy
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-muted-foreground hover:text-primary cursor-pointer"
              onClick={handleTermsOfService}
              type="button"
            >
              Terms of Service
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};