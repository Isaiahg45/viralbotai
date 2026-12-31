import { Card } from "@/components/ui/card";
import { TrendingUp, Zap, DollarSign, Heart, Gamepad2, BookOpen, Clapperboard, Film, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const trendingNiches = [
  { id: 1, name: "Sports Content", icon: TrendingUp, color: "text-green-400", path: "/create-video" },
  { id: 2, name: "Gaming Clips", icon: Gamepad2, color: "text-blue-400", path: "/create-video" },
  { id: 3, name: "Streamer Content", icon: Heart, color: "text-pink-400", path: "/create-video" },
  { id: 4, name: "Storytelling", icon: BookOpen, color: "text-purple-400", path: "/create-video" },
  { id: 5, name: "Reaction Videos", icon: Heart, color: "text-red-400", path: "/create-video" },
  { id: 6, name: "Video Edits", icon: Zap, color: "text-cyan-400", path: "/create-video" },
  { id: 7, name: "Motivational Content", icon: TrendingUp, color: "text-yellow-400", path: "/create-video" },
  { id: 8, name: "Educational Tips", icon: BookOpen, color: "text-indigo-400", path: "/create-video" },
  { id: 9, name: "Lifestyle Vlogs", icon: DollarSign, color: "text-teal-400", path: "/create-video" },
  { id: 10, name: "Action", icon: Clapperboard, color: "text-orange-400", path: "/create-video" },
  { id: 11, name: "Movie Clips", icon: Film, color: "text-rose-400", path: "/create-video" },
  { id: 12, name: "Anime", icon: Sparkles, color: "text-violet-400", path: "/create-video" }
];

export const NicheSelector = () => {
  const navigate = useNavigate();

  const handleNicheSelect = (nichePath: string) => {
    navigate(nichePath);
  };

  return (
    <section className="py-20 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">
            Choose Your <span className="bg-gradient-primary bg-clip-text text-transparent">Viral Niche</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Select from trending niches. Our AI analyzes viral patterns to maximize your reach.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {trendingNiches.map((niche) => {
            const IconComponent = niche.icon;
            return (
              <Card key={niche.id} className="p-6 bg-card/50 backdrop-blur-sm border-primary/10 hover:border-primary/30 hover:shadow-card transition-all duration-300 cursor-pointer group" onClick={() => handleNicheSelect(niche.path)}>
                <div className="flex items-center mb-4">
                  <div className={`p-3 rounded-lg bg-primary/10 ${niche.color} group-hover:scale-110 transition-transform duration-300`}>
                    <IconComponent className="w-6 h-6" />
                  </div>
                </div>
                <h3 className="font-semibold text-base mb-1">{niche.name}</h3>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};