import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Music, Loader2, RefreshCw, Sparkles, Copy, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AudioSuggestion {
  style: string;
  description: string;
  reason: string;
  mood: string;
}

interface AudioSuggestionsProps {
  videoId?: string;
  niche?: string | null;
  title?: string;
  description?: string;
  transcription?: string | null;
  savedSuggestions?: AudioSuggestion[] | null;
  compact?: boolean;
}

export const AudioSuggestions = ({ 
  videoId,
  niche, 
  title, 
  description, 
  transcription,
  savedSuggestions,
  compact = false
}: AudioSuggestionsProps) => {
  const [suggestions, setSuggestions] = useState<AudioSuggestion[]>(savedSuggestions || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const fetchSuggestions = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('suggest-audio', {
        body: { 
          niche: niche || 'general', 
          title: title || '', 
          description: description || '',
          transcription: transcription || ''
        }
      });

      if (fnError) throw fnError;

      if (data?.suggestions) {
        setSuggestions(data.suggestions);
        
        // Save to database if we have a videoId
        if (videoId) {
          const { error: updateError } = await supabase
            .from('processed_videos')
            .update({ audio_suggestions: data.suggestions })
            .eq('id', videoId);
          
          if (updateError) {
            console.error('Failed to save audio suggestions:', updateError);
          }
        }
      } else if (data?.error) {
        throw new Error(data.error);
      }
    } catch (err: any) {
      console.error('Error fetching audio suggestions:', err);
      setError(err.message || 'Failed to generate suggestions');
      toast({
        title: "Couldn't generate suggestions",
        description: "Using default suggestions based on your video niche.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Use saved suggestions if available, otherwise fetch
    if (savedSuggestions && savedSuggestions.length > 0) {
      setSuggestions(savedSuggestions);
    } else if (!suggestions.length) {
      fetchSuggestions();
    }
  }, [savedSuggestions]);

  const copyToClipboard = (suggestion: AudioSuggestion, index: number) => {
    const text = `${suggestion.style}: ${suggestion.description}`;
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast({
      title: "Copied!",
      description: "Audio suggestion copied to clipboard",
    });
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getMoodColor = (mood: string) => {
    const moodColors: Record<string, string> = {
      'energetic': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
      'peaceful': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      'dramatic': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      'uplifting': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      'intense': 'bg-red-500/20 text-red-400 border-red-500/30',
      'playful': 'bg-pink-500/20 text-pink-400 border-pink-500/30',
      'epic': 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
      'focused': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
      'determined': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      'silly': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      'fun': 'bg-lime-500/20 text-lime-400 border-lime-500/30',
      'viral': 'bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30',
      'professional': 'bg-slate-500/20 text-slate-400 border-slate-500/30',
      'calm': 'bg-teal-500/20 text-teal-400 border-teal-500/30',
      'confident': 'bg-green-500/20 text-green-400 border-green-500/30',
      'relaxed': 'bg-sky-500/20 text-sky-400 border-sky-500/30',
      'happy': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    };
    return moodColors[mood.toLowerCase()] || 'bg-primary/20 text-primary border-primary/30';
  };

  if (compact) {
    return (
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-primary" />
            <h3 className="font-semibold">Suggested Audio</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchSuggestions}
            disabled={loading}
            className="h-7 text-xs"
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-xs text-muted-foreground">Generating...</span>
          </div>
        ) : suggestions.length === 0 ? (
          <p className="text-xs text-muted-foreground">No audio suggestions yet.</p>
        ) : (
          <div className="space-y-2">
            {suggestions.slice(0, 3).map((suggestion, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-2 p-2 rounded bg-muted/30 group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{suggestion.style}</span>
                    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${getMoodColor(suggestion.mood)}`}>
                      {suggestion.mood}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{suggestion.description}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => copyToClipboard(suggestion, index)}
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                >
                  {copiedIndex === index ? (
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    );
  }

  return (
    <Card className="p-6 mb-6 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Music className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold">Suggested Audio</h2>
          <Badge variant="secondary" className="ml-2">
            <Sparkles className="w-3 h-3 mr-1" />
            AI Generated
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchSuggestions}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span className="ml-2">Regenerate</span>
        </Button>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Based on your video content, here are audio styles that could make it more engaging:
      </p>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Analyzing your video for perfect audio...</span>
        </div>
      ) : error && suggestions.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={fetchSuggestions} className="mt-3">
            Try Again
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {suggestions.map((suggestion, index) => (
            <div
              key={index}
              className="p-4 rounded-lg bg-background/50 border hover:border-primary/40 transition-colors group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-semibold text-foreground">{suggestion.style}</h4>
                    <Badge variant="outline" className={getMoodColor(suggestion.mood)}>
                      {suggestion.mood}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {suggestion.description}
                  </p>
                  <p className="text-xs text-primary/80 italic">
                    💡 {suggestion.reason}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => copyToClipboard(suggestion, index)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {copiedIndex === index ? (
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 rounded-lg bg-muted/30 border border-dashed">
        <Label className="text-xs text-muted-foreground">
          💡 <strong>Pro Tip:</strong> Search for these audio styles on TikTok's sound library, Epidemic Sound, or Artlist to find royalty-free tracks that match these descriptions.
        </Label>
      </div>
    </Card>
  );
};
