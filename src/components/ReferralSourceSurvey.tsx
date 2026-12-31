import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const REFERRAL_OPTIONS = [
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'tiktok_video', label: 'TikTok Video' },
  { id: 'instagram_reel', label: 'Instagram Reel' },
  { id: 'reddit', label: 'Reddit' },
  { id: 'twitter', label: 'Twitter' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'google', label: 'Google' },
  { id: 'advertisement', label: 'Advertisement' },
  { id: 'outreach', label: 'Word of mouth' },
];

interface ReferralSourceSurveyProps {
  onComplete: () => void;
  userId?: string;
}

export const ReferralSourceSurvey = ({ onComplete, userId }: ReferralSourceSurveyProps) => {
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [otherText, setOtherText] = useState('');
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const handleToggleSource = (sourceId: string) => {
    setSelectedSources(prev => 
      prev.includes(sourceId) 
        ? prev.filter(id => id !== sourceId)
        : [...prev, sourceId]
    );
  };

  const handleToggleOther = () => {
    setShowOtherInput(prev => !prev);
    if (showOtherInput) {
      setOtherText('');
    }
  };

  const handleSubmit = async () => {
    // Build final sources array
    const finalSources = [...selectedSources];
    if (showOtherInput && otherText.trim()) {
      finalSources.push(`other: ${otherText.trim()}`);
    }

    if (finalSources.length === 0) {
      toast({
        title: "Please select at least one option",
        description: "Let us know how you found ViralBot AI.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      // If user is logged in, save to database
      if (userId) {
        const { error } = await supabase
          .from('referral_sources')
          .insert({
            user_id: userId,
            sources: finalSources,
          });

        if (error) {
          console.error('Error saving referral source:', error);
          // Don't block the user if saving fails
        }
      } else {
        // Store in localStorage for later submission after email confirmation
        localStorage.setItem('pending_referral_sources', JSON.stringify(finalSources));
      }

      toast({
        title: "Thanks for letting us know!",
        description: "We appreciate your feedback.",
      });
      
      onComplete();
    } catch (error) {
      console.error('Error submitting referral source:', error);
      // Still complete even if there's an error
      onComplete();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkip = () => {
    // Mark as skipped so we don't ask again
    if (userId) {
      // Insert an empty record to mark as completed
      supabase
        .from('referral_sources')
        .insert({
          user_id: userId,
          sources: ['skipped'],
        })
        .then(() => {});
    } else {
      localStorage.setItem('pending_referral_sources', JSON.stringify(['skipped']));
    }
    onComplete();
  };

  return (
    <Card className="w-full max-w-md bg-card/50 backdrop-blur-sm border-primary/10">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">
          How did you hear about{' '}
          <span className="bg-gradient-primary bg-clip-text text-transparent">ViralBot AI</span>?
        </CardTitle>
        <CardDescription>
          Select all that apply
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-3">
          {REFERRAL_OPTIONS.map((option) => (
            <div
              key={option.id}
              className={`flex items-center space-x-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                selectedSources.includes(option.id)
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
              onClick={() => handleToggleSource(option.id)}
            >
              <Checkbox
                id={option.id}
                checked={selectedSources.includes(option.id)}
                onCheckedChange={() => handleToggleSource(option.id)}
              />
              <Label
                htmlFor={option.id}
                className="cursor-pointer text-sm font-medium leading-none"
              >
                {option.label}
              </Label>
            </div>
          ))}
          
          {/* Other option */}
          <div
            className={`flex items-center space-x-3 p-3 rounded-lg border cursor-pointer transition-colors ${
              showOtherInput
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50'
            }`}
            onClick={handleToggleOther}
          >
            <Checkbox
              id="other"
              checked={showOtherInput}
              onCheckedChange={handleToggleOther}
            />
            <Label
              htmlFor="other"
              className="cursor-pointer text-sm font-medium leading-none"
            >
              Other
            </Label>
          </div>
        </div>

        {/* Other text input */}
        {showOtherInput && (
          <Input
            placeholder="Please specify..."
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            className="bg-background/50"
          />
        )}

        <div className="flex flex-col gap-3">
          <Button 
            onClick={handleSubmit} 
            disabled={submitting}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              'Continue'
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
