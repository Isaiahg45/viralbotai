import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Hash, Lightbulb, TrendingUp, Sparkles } from "lucide-react";

const recommendations = [
  {
    icon: Clock,
    title: "Best Time to Post",
    items: [
      { platform: "TikTok", value: "Tue & Thu, 7–9 PM", detail: "Based on your audience timezone" },
      { platform: "Instagram", value: "Wed & Fri, 11 AM – 1 PM", detail: "When engagement peaks" },
    ],
  },
  {
    icon: Hash,
    title: "Recommended Hashtags",
    items: [
      { platform: "TikTok", value: "#fyp #viral #trending #foryou", detail: "Top discovery tags this week" },
      { platform: "Instagram", value: "#reels #explore #instagood", detail: "Maximize Reels reach" },
    ],
  },
  {
    icon: Lightbulb,
    title: "Content Suggestions",
    items: [
      { platform: "General", value: "Hook-first storytelling", detail: "Videos with strong hooks get 3x more watch time" },
      { platform: "General", value: "Reply to comments with video", detail: "Boosts engagement by 40%" },
    ],
  },
];

export const ContentAdvisor = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary via-purple-500 to-pink-500 text-primary-foreground">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">AI Content Advisor</h2>
          <p className="text-sm text-muted-foreground">
            Personalized recommendations to boost your reach
          </p>
        </div>
        <Badge variant="secondary" className="ml-auto text-xs">
          <TrendingUp className="w-3 h-3 mr-1" />
          Updated daily
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {recommendations.map((rec) => (
          <Card key={rec.title} className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <rec.icon className="w-4 h-4 text-primary" />
                {rec.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {rec.items.map((item, i) => (
                <div key={i} className="p-3 rounded-lg bg-muted/50 space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {item.platform}
                    </Badge>
                  </div>
                  <p className="font-medium text-sm">{item.value}</p>
                  <p className="text-xs text-muted-foreground">{item.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-dashed border-primary/30 bg-primary/5">
        <CardContent className="py-6 text-center">
          <Sparkles className="w-8 h-8 mx-auto text-primary mb-3" />
          <p className="text-sm text-muted-foreground">
            These recommendations will become personalized once you connect your accounts and start posting content.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
