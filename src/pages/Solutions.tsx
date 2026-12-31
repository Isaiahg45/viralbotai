import { useParams, useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { ArrowRight, Mic, Video, Tv, GraduationCap, Gamepad2, Scissors, Instagram, Youtube, MonitorPlay, Users, Sparkles, Repeat, Wand2 } from "lucide-react";


const solutionsData: Record<string, {
  icon: React.ElementType;
  badge: string;
  headline: string;
  description: string;
  cta: string;
  features: { icon: React.ElementType; label: string }[];
}> = {
  podcasters: {
    icon: Mic,
    badge: "For Podcasters",
    headline: "Turn Your Podcast Into Viral Clips",
    description: "Upload your full podcast episode and let ViralBot extract the most shareable moments. Get perfectly captioned vertical clips ready for every platform in minutes, not hours.",
    cta: "Start Creating Podcast Clips",
    features: [
      { icon: Sparkles, label: "Automations" },
      { icon: Wand2, label: "AI Edits" },
      { icon: Repeat, label: "Long to Short" },
    ],
  },
  youtubers: {
    icon: Video,
    badge: "For YouTubers",
    headline: "Turn Long Videos Into Viral Shorts",
    description: "Stop spending hours manually cutting clips. ViralBot analyzes your full YouTube video, identifies the hooks and highlights, and exports vertical Shorts with captions and hashtags baked in.",
    cta: "Start Creating Shorts",
    features: [
      { icon: Sparkles, label: "Auto Highlights" },
      { icon: Wand2, label: "AI Captions" },
      { icon: Repeat, label: "Long to Short" },
    ],
  },
  streamers: {
    icon: Tv,
    badge: "For Streamers",
    headline: "Stream Highlights, Automatically Clipped",
    description: "Your best stream moments deserve to live beyond Twitch. Upload your VOD and ViralBot pulls out the clutch plays, funny reactions, and hype moments—formatted and captioned for TikTok, Reels, and Shorts.",
    cta: "Start Clipping Streams",
    features: [
      { icon: Sparkles, label: "Auto Detection" },
      { icon: Wand2, label: "AI Edits" },
      { icon: Repeat, label: "Multi-Platform" },
    ],
  },
  educators: {
    icon: GraduationCap,
    badge: "For Educators",
    headline: "Make Educational Content That Goes Viral",
    description: "Break down long lectures and tutorials into focused, bite-sized clips that students actually watch. ViralBot adds clear subtitles and formats each clip for maximum engagement on social platforms.",
    cta: "Start Creating Edu Content",
    features: [
      { icon: Sparkles, label: "Smart Splits" },
      { icon: Wand2, label: "AI Subtitles" },
      { icon: Repeat, label: "Repurpose Content" },
    ],
  },
  gaming: {
    icon: Gamepad2,
    badge: "For Gaming Creators",
    headline: "Gaming Clips That Pop Off",
    description: "From clutch plays to epic fails, ViralBot helps you clip, caption, and export your best gaming moments. Batch process entire sessions and have a week's worth of content ready in minutes.",
    cta: "Start Creating Gaming Clips",
    features: [
      { icon: Sparkles, label: "Highlight Detection" },
      { icon: Wand2, label: "AI Effects" },
      { icon: Repeat, label: "Batch Processing" },
    ],
  },
  clippers: {
    icon: Scissors,
    badge: "For Clippers",
    headline: "Deliver 10x More Clips, Earn 10x More",
    description: "Freelance clipping just got scalable. Use ViralBot's bulk processing to handle multiple creator accounts, trim and caption videos faster, and deliver more content per campaign without burning out.",
    cta: "Start Scaling Your Business",
    features: [
      { icon: Users, label: "Bulk Processing" },
      { icon: Wand2, label: "AI Edits" },
      { icon: Sparkles, label: "Scale Earnings" },
    ],
  },
  "instagram-pages": {
    icon: Instagram,
    badge: "For Instagram Theme Pages",
    headline: "Build Your Theme Page Empire",
    description: "Growing an Instagram theme page means posting consistently. ViralBot lets you batch-create captioned Reels from source videos so you can maintain a posting schedule without the manual grind.",
    cta: "Start Growing Your Page",
    features: [
      { icon: Sparkles, label: "Batch Creation" },
      { icon: Wand2, label: "AI Captions" },
      { icon: Repeat, label: "Auto Format" },
    ],
  },
  "youtube-shorts": {
    icon: Youtube,
    badge: "For YouTube Shorts",
    headline: "Your AI Agent for Shorts Channels",
    description: "Running a Shorts channel is a volume game. ViralBot helps you clip, subtitle, and optimize each video for watch time so you can focus on growing your channel instead of editing in timeline software.",
    cta: "Start Creating Shorts",
    features: [
      { icon: Sparkles, label: "AI Agent" },
      { icon: Wand2, label: "Auto Subtitles" },
      { icon: Repeat, label: "Bulk Upload" },
    ],
  },
  "tiktok-pages": {
    icon: MonitorPlay,
    badge: "For TikTok Pages",
    headline: "Viral TikTok Content on Autopilot",
    description: "Keep your TikTok page fed with fresh clips. ViralBot trims your source footage, adds scroll-stopping captions, and suggests trending hashtags—so every post has the best chance of blowing up.",
    cta: "Start Going Viral",
    features: [
      { icon: Sparkles, label: "Trend Detection" },
      { icon: Wand2, label: "AI Optimization" },
      { icon: Repeat, label: "Auto Hashtags" },
    ],
  },
  faceless: {
    icon: Users,
    badge: "For Faceless Channels",
    headline: "No Face, All Profit",
    description: "Build a content brand without ever showing your face. ViralBot helps faceless creators clip, caption, and repurpose footage into engaging short-form videos that grow audiences on autopilot.",
    cta: "Start Your Faceless Channel",
    features: [
      { icon: Sparkles, label: "AI Generation" },
      { icon: Wand2, label: "Auto Voiceover" },
      { icon: Repeat, label: "Batch Create" },
    ],
  },
};

const Solutions = () => {
  const { niche } = useParams<{ niche: string }>();
  const navigate = useNavigate();

  const data = niche ? solutionsData[niche] : null;

  if (!data) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navigation />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-4">Solution Not Found</h1>
            <Button onClick={() => navigate("/")}>Go Home</Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const IconComponent = data.icon;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navigation />
      
      <div className="flex-1 pt-28 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Hero */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/30 bg-primary/5 mb-8">
              <IconComponent className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">{data.badge}</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              {data.headline}
            </h1>

            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10">
              {data.description}
            </p>

            <Button
              variant="hero"
              size="lg"
              className="text-lg px-8 py-6 mb-10"
              onClick={() => navigate("/auth?tab=signup")}
            >
              {data.cta}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>

            {/* Feature pills */}
            <div className="flex flex-wrap justify-center gap-3">
              {data.features.map((feat) => (
                <div
                  key={feat.label}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-muted/50 text-sm text-muted-foreground"
                >
                  <feat.icon className="w-4 h-4 text-primary" />
                  {feat.label}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="text-center mt-12">
            <p className="text-muted-foreground mb-4">Ready to transform your content?</p>
            <Button
              variant="hero"
              size="lg"
              onClick={() => navigate("/auth?tab=signup")}
            >
              Get Started Free
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Solutions;
