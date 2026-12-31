import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Zap, 
  Share2, 
  TrendingUp, 
  Download, 
  Users, 
  DollarSign,
  Clock,
  Shield,
  BarChart3
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "Create professional videos in 1-3 minutes, not hours",
    color: "text-yellow-400"
  },
  {
    icon: Share2,
    title: "Connect Social Media",
    description: "Link your TikTok, Instagram & YouTube — track analytics and grow your audience",
    color: "text-blue-400"
  },
  {
    icon: BarChart3,
    title: "Analytics Dashboard",
    description: "Track followers, engagement, and growth across all your social platforms",
    color: "text-green-400"
  },
  {
    icon: Download,
    title: "Ready to Post",
    description: "AI-clips are easily accessible and free to download after creation",
    color: "text-blue-400"
  },
  {
    icon: Users,
    title: "Faceless Content",
    description: "No need to show your face or film yourself",
    color: "text-pink-400"
  },
  {
    icon: DollarSign,
    title: "Monetization Ready",
    description: "Optimized for affiliate links and sponsored content",
    color: "text-emerald-400"
  },
  {
    icon: Clock,
    title: "Bulk Upload",
    description: "Upload and process multiple videos at once for consistent posting",
    color: "text-orange-400"
  },
  {
    icon: Shield,
    title: "100% Original",
    description: "Unique content that won't get flagged or copyrighted",
    color: "text-red-400"
  }
];

export const FeaturesSection = () => {
  return (
    <section className="py-20 px-4 relative">
      {/* Background Gradients */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary-glow/10 rounded-full blur-3xl"></div>
      
      <div className="max-w-6xl mx-auto relative z-10">
        <div className="text-center mb-16">
          <Badge variant="secondary" className="mb-4 bg-primary/20 text-primary border-primary/30">
            Powerful Features
          </Badge>
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            Everything You Need to Go <span className="bg-gradient-primary bg-clip-text text-transparent">Viral</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-3xl mx-auto">
            ViralBot AI combines cutting-edge AI technology with proven viral strategies 
            to help creators succeed on TikTok without the traditional barriers.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <Card 
                key={index} 
                className="p-6 bg-card/30 backdrop-blur-sm border-primary/10 hover:border-primary/30 hover:shadow-card transition-all duration-300 group"
              >
                <div className={`p-3 rounded-lg bg-primary/10 ${feature.color} w-fit mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <IconComponent className="w-6 h-6" />
                </div>
                
                <h3 className="font-semibold text-lg mb-3">{feature.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {feature.description}
                </p>
              </Card>
            );
          })}
        </div>

        <div className="mt-16 text-center">
          <Card className="inline-block p-6 bg-gradient-primary/10 backdrop-blur-sm border-primary/20">
            <div className="flex items-center justify-center gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">$0</div>
                <div className="text-sm text-muted-foreground">No Cost</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">1-3 min</div>
                <div className="text-sm text-muted-foreground">Creation Time</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};