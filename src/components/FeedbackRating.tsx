import { useState } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface FeedbackRatingProps {
  userId: string;
}

export const FeedbackRating = ({ userId }: FeedbackRatingProps) => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({
        title: "Rating Required",
        description: "Please select a star rating before submitting.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('user_feedback')
        .insert({
          user_id: userId,
          rating,
          feedback_text: feedbackText.trim() || null,
        });

      if (error) throw error;

      setHasSubmitted(true);
      toast({
        title: "Thank You!",
        description: "Your feedback has been submitted successfully.",
      });
    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      toast({
        title: "Error",
        description: "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (hasSubmitted) {
    return (
      <Card className="border-border/50 bg-card/50">
        <CardContent className="pt-6 text-center">
          <div className="flex justify-center gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={cn(
                  "h-5 w-5",
                  star <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"
                )}
              />
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Thanks for rating ViralBot AI!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Rate Your Experience</CardTitle>
        <CardDescription>
          Your feedback helps improve ViralBot AI.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Star Rating */}
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className="group transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary/50 rounded"
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(0)}
              onClick={() => setRating(star)}
            >
              <Star
                className={cn(
                  "h-8 w-8 transition-colors duration-150",
                  (hoveredRating || rating) >= star
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-muted-foreground/40 group-hover:text-yellow-400/60"
                )}
              />
            </button>
          ))}
        </div>

        {/* Feedback Text */}
        <Textarea
          placeholder="What did you like or dislike? (optional)"
          value={feedbackText}
          onChange={(e) => setFeedbackText(e.target.value)}
          className="resize-none bg-background/50"
          rows={3}
          maxLength={500}
        />

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || rating === 0}
          className="w-full"
          size="sm"
        >
          {isSubmitting ? "Sending..." : "Send Feedback"}
        </Button>
      </CardContent>
    </Card>
  );
};
