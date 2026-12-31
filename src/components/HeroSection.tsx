import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const HeroSection = () => {
  const navigate = useNavigate();
  const [currentPlatform, setCurrentPlatform] = useState(0);
  const [mounted, setMounted] = useState(false);
  const platforms = ["TikTok", "Instagram", "YouTube", "LinkedIn"];

  useEffect(() => {
    // Trigger entrance animation after mount
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPlatform((prev) => (prev + 1) % platforms.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateVideo = () => {
    navigate("/create-video");
  };

  const handleWatchDemo = () => {
    const demoSection = document.getElementById('demo-section');
    if (demoSection) {
      demoSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative flex items-center justify-center overflow-hidden" style={{ minHeight: '88vh' }}>
      
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-background/90"></div>
      
      {/* Gradient Overlays */}
      <div className="absolute inset-0 bg-gradient-hero opacity-10"></div>

      {/* Animated blobs */}
      <div
        className="absolute top-20 left-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl transition-all duration-[2000ms] ease-out"
        style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'scale(1)' : 'scale(0.4)' }}
      ></div>
      <div
        className="absolute bottom-20 right-20 w-96 h-96 bg-primary-glow/20 rounded-full blur-3xl transition-all duration-[2400ms] ease-out"
        style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'scale(1)' : 'scale(0.4)' }}
      ></div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-20">
        <div className="text-center">

          {/* Headline */}
          <h1
            className="text-5xl lg:text-7xl font-bold mb-6 leading-tight transition-all duration-700 ease-out delay-150"
            style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(30px)' }}
          >
            Create <span className="text-white">Viral</span>{" "}
            <span key={currentPlatform} className="inline-block animate-fade-in bg-gradient-hero bg-clip-text text-transparent">
              {platforms[currentPlatform]}
            </span>{" "}
            Videos in Minutes with AI
          </h1>

          {/* Subtitle */}
          <p
            className="text-xl text-muted-foreground mb-8 leading-relaxed transition-all duration-700 ease-out delay-300"
            style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(30px)' }}
          >
            Upload a clip. Get a viral post. That simple.
          </p>

          {/* CTA Buttons */}
          <div
            className="flex flex-col sm:flex-row gap-4 mb-8 justify-center transition-all duration-700 ease-out delay-500"
            style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(30px)' }}
          >
            <Button variant="glow" size="lg" className="text-lg px-8 py-4" onClick={handleCreateVideo}>
              <Play className="w-5 h-5 mr-2" />
              Create Your First Video
            </Button>
            <Button variant="outline" size="lg" className="text-lg px-8 py-4" onClick={handleWatchDemo}>
              Watch Demo
            </Button>
          </div>


        </div>
      </div>

      {/* Scroll hint — peek into next section */}
      <div
        className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-card/60 to-transparent pointer-events-none transition-opacity duration-1000 delay-[800ms]"
        style={{ opacity: mounted ? 1 : 0 }}
      ></div>
    </section>
  );
};
