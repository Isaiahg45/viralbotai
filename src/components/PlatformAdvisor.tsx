import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Loader2, 
  Target, 
  Users, 
  Lightbulb,
  TrendingUp,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Youtube,
  Instagram,
  Linkedin
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={className} fill="currentColor">
    <path d="M16.656 1.029c1.637-0.025 3.262-0.012 4.886-0.025 0.054 2.031 0.878 3.859 2.189 5.213l-0.002-0.002c1.411 1.271 3.247 2.095 5.271 2.235l0.028 0.002v5.036c-1.912-0.048-3.71-0.489-5.331-1.247l0.082 0.034c-0.784-0.377-1.447-0.764-2.077-1.196l0.052 0.034c-0.012 3.649 0.012 7.298-0.025 10.934-0.103 1.853-0.719 3.543-1.707 4.954l0.020-0.031c-1.652 2.366-4.328 3.919-7.371 4.011l-0.014 0c-0.123 0.006-0.268 0.009-0.414 0.009-1.73 0-3.347-0.482-4.725-1.319l0.040 0.023c-2.508-1.509-4.238-4.091-4.558-7.094l-0.004-0.041c-0.025-0.625-0.037-1.25-0.012-1.862 0.49-4.779 4.494-8.476 9.361-8.476 0.547 0 1.083 0.047 1.604 0.136l-0.056-0.008c0.025 1.849-0.050 3.699-0.050 5.548-0.423-0.153-0.911-0.242-1.42-0.242-1.868 0-3.457 1.194-4.045 2.861l-0.009 0.030c-0.133 0.427-0.21 0.918-0.21 1.426 0 0.206 0.013 0.41 0.037 0.61l-0.002-0.024c0.332 2.046 2.086 3.59 4.201 3.59 0.061 0 0.121-0.001 0.181-0.004l-0.009 0c1.463-0.044 2.733-0.831 3.451-1.994l0.010-0.018c0.267-0.372 0.45-0.822 0.511-1.311l0.001-0.014c0.125-2.237 0.075-4.461 0.087-6.698 0.012-5.036-0.012-10.060 0.025-15.083z"/>
  </svg>
);

interface PlatformAdvice {
  platforms: {
    name: string;
    score: number;
    reason: string;
    bestPostingTime?: string;
  }[];
  targetAudience: {
    demographics: string;
    interests: string[];
    ageRange: string;
    tone: string;
  };
  contentTips: string[];
}

interface PlatformAdvisorProps {
  transcription?: string;
  description?: string;
  niche?: string;
  fileName?: string;
  onAdviceGenerated?: (advice: PlatformAdvice) => void;
  className?: string;
  compact?: boolean;
}

const getPlatformIcon = (name: string) => {
  switch (name.toLowerCase()) {
    case 'tiktok':
      return <TikTokIcon className="w-4 h-4" />;
    case 'instagram reels':
    case 'instagram':
      return <Instagram className="w-4 h-4" />;
    case 'youtube shorts':
    case 'youtube':
      return <Youtube className="w-4 h-4" />;
    case 'linkedin':
      return <Linkedin className="w-4 h-4" />;
    default:
      return <Target className="w-4 h-4" />;
  }
};

const getScoreColor = (score: number) => {
  if (score >= 8) return "text-emerald-400";
  if (score >= 6) return "text-amber-400";
  return "text-red-400";
};

const getScoreBg = (score: number) => {
  if (score >= 8) return "bg-emerald-500/20 border-emerald-500/30";
  if (score >= 6) return "bg-amber-500/20 border-amber-500/30";
  return "bg-red-500/20 border-red-500/30";
};

export const PlatformAdvisor = ({
  transcription,
  description,
  niche,
  fileName,
  onAdviceGenerated,
  className,
  compact = false
}: PlatformAdvisorProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [advice, setAdvice] = useState<PlatformAdvice | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);
  const { toast } = useToast();

  const fetchAdvice = async () => {
    if (!transcription && !description && !fileName) {
      toast({
        title: "No content",
        description: "Upload a video or add a description first.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('platform-advisor', {
        body: { transcription, description, niche, fileName }
      });

      if (error) throw error;

      setAdvice(data);
      onAdviceGenerated?.(data);
      setIsExpanded(true);
    } catch (error) {
      console.error('Platform advisor error:', error);
      toast({
        title: "Analysis failed",
        description: error instanceof Error ? error.message : "Could not analyze content",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (compact && !advice) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={fetchAdvice}
        disabled={isLoading}
        className={cn("gap-2 border-primary/50 hover:bg-primary/10", className)}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Target className="w-4 h-4" />
        )}
        {isLoading ? "Analyzing..." : "Where to Post?"}
      </Button>
    );
  }

  return (
    <Card className={cn(
      "overflow-hidden transition-all",
      advice 
        ? "bg-gradient-to-br from-card via-primary/5 to-purple-500/5 border-primary/30" 
        : "bg-card border-primary/20",
      className
    )}>
      {/* Header */}
      <div 
        className={cn(
          "p-4 flex items-center justify-between cursor-pointer transition-colors",
          advice && "hover:bg-primary/5"
        )}
        onClick={() => advice && setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2 rounded-lg",
            advice ? "bg-gradient-to-br from-primary to-purple-500" : "bg-primary/10"
          )}>
            <Target className={cn("w-5 h-5", advice ? "text-white" : "text-primary")} />
          </div>
          <div>
            <h3 className="font-semibold flex items-center gap-2">
              Platform & Audience Advisor
              <Badge variant="outline" className="text-xs border-primary/50 bg-primary/5">
                <Sparkles className="w-3 h-3 mr-1" />
                AI
              </Badge>
            </h3>
            <p className="text-xs text-muted-foreground">
              {advice ? "Click to expand/collapse" : "Get AI recommendations for where to post"}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {!advice && (
            <Button
              onClick={(e) => {
                e.stopPropagation();
                fetchAdvice();
              }}
              disabled={isLoading}
              size="sm"
              className="gap-2 bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <TrendingUp className="w-4 h-4" />
                  Analyze
                </>
              )}
            </Button>
          )}
          {advice && (
            isExpanded ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
      </div>

      {/* Content */}
      {advice && isExpanded && (
        <div className="p-4 pt-0 space-y-4 animate-in slide-in-from-top-2 duration-200">
          {/* Platform Recommendations */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-primary flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Best Platforms
            </h4>
            <div className="grid gap-2">
              {advice.platforms.map((platform, idx) => (
                <div 
                  key={platform.name}
                  className={cn(
                    "p-3 rounded-lg border transition-all",
                    idx === 0 ? "bg-gradient-to-r from-primary/10 to-purple-500/10 border-primary/30" : "bg-secondary/30 border-border"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getPlatformIcon(platform.name)}
                      <span className="font-medium text-sm">{platform.name}</span>
                      {idx === 0 && (
                        <Badge className="bg-primary/20 text-primary border-0 text-xs">
                          Top Pick
                        </Badge>
                      )}
                    </div>
                    <Badge 
                      variant="outline" 
                      className={cn("font-bold", getScoreBg(platform.score), getScoreColor(platform.score))}
                    >
                      {platform.score}/10
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{platform.reason}</p>
                  {platform.bestPostingTime && (
                    <div className="flex items-center gap-1 text-xs text-primary/80">
                      <Clock className="w-3 h-3" />
                      Best time: {platform.bestPostingTime}
                    </div>
                  )}
                  <Progress 
                    value={platform.score * 10} 
                    className="h-1.5 mt-2" 
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Target Audience */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-purple-400 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Target Audience
            </h4>
            <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Demographics</p>
                  <p className="text-sm font-medium">{advice.targetAudience.demographics}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Age Range</p>
                  <p className="text-sm font-medium">{advice.targetAudience.ageRange}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Tone</p>
                <p className="text-sm font-medium">{advice.targetAudience.tone}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-2">Interests</p>
                <div className="flex flex-wrap gap-1.5">
                  {advice.targetAudience.interests.map((interest, idx) => (
                    <Badge 
                      key={idx} 
                      variant="outline" 
                      className="text-xs border-purple-500/30 bg-purple-500/5"
                    >
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Content Tips */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
              <Lightbulb className="w-4 h-4" />
              Content Tips
            </h4>
            <div className="space-y-2">
              {advice.contentTips.map((tip, idx) => (
                <div 
                  key={idx}
                  className="flex items-start gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20"
                >
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <p className="text-xs">{tip}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Refresh button */}
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAdvice}
            disabled={isLoading}
            className="w-full gap-2 border-primary/30 hover:bg-primary/10"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <TrendingUp className="w-4 h-4" />
            )}
            Refresh Analysis
          </Button>
        </div>
      )}
    </Card>
  );
};
