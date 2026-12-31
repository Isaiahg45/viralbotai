import { useRef } from "react";

const DEMO_VIDEO = "/videos/Lebron_James_Demo.mp4";

export const DemoSection = () => {
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 3;
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && videoRef.current.ended) {
      videoRef.current.currentTime = 3;
      videoRef.current.play();
    }
  };

  const handleEnded = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 3;
      videoRef.current.play();
    }
  };

  return (
    <section id="demo-section" className="py-16 px-4 bg-gradient-to-b from-background to-card/30">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            See <span className="bg-gradient-primary bg-clip-text text-transparent">ViralBot AI</span> in Action
          </h2>
          <p className="text-muted-foreground text-lg">Watch how we transform raw footage into viral-ready content</p>
        </div>

        <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-primary/20">
          <video
            ref={videoRef}
            className="w-full aspect-video object-contain"
            controls
            autoPlay
            muted
            playsInline
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleEnded}
            onTimeUpdate={handleTimeUpdate}
          >
            <source src={DEMO_VIDEO} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
          {/* Glow effect */}
          <div className="absolute -inset-1 bg-gradient-hero opacity-20 blur-xl -z-10 rounded-2xl"></div>
        </div>
      </div>
    </section>
  );
};