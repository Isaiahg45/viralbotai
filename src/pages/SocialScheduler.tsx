import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Clock, Rocket } from "lucide-react";

const SocialScheduler = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navigation />
      
      <main className="flex-1 pt-24 pb-12 px-4 flex items-center justify-center">
        <Card className="max-w-lg w-full border-2 border-primary/20 bg-gradient-to-br from-card via-secondary/20 to-card">
          <CardContent className="pt-12 pb-10 px-8 text-center">
            {/* Animated Icon */}
            <div className="relative mx-auto w-24 h-24 mb-8">
              <div className="absolute inset-0 bg-gradient-to-r from-primary via-purple-500 to-pink-500 rounded-full blur-xl opacity-40 animate-pulse" />
              <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-primary via-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-primary/30">
                <Rocket className="w-10 h-10 text-white" />
              </div>
            </div>
            
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">
              Coming Soon
            </h1>
            
            <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
              We're building something amazing! The Social Media Scheduler will help you automate your content across all platforms.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <span>Schedule posts</span>
              </div>
              <div className="hidden sm:block w-1 h-1 bg-muted-foreground/30 rounded-full" />
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-400" />
                <span>Track analytics</span>
              </div>
            </div>
            
            <p className="mt-8 text-xs text-muted-foreground/70">
              Stay tuned for updates!
            </p>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default SocialScheduler;
