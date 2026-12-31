import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

const SURVEY_COMPLETED_KEY = 'viralbot_survey_completed';

export const useReferralSurvey = (userId: string | undefined) => {
  const [hasCompletedSurvey, setHasCompletedSurvey] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSurveyStatus = async () => {
      if (!userId) {
        setLoading(false);
        setHasCompletedSurvey(null);
        return;
      }
      
      // Check localStorage first for immediate response
      const localCompleted = localStorage.getItem(`${SURVEY_COMPLETED_KEY}_${userId}`);
      if (localCompleted === 'true') {
        setLoading(false);
        setHasCompletedSurvey(true);
        return;
      }
      
      // Add timeout to prevent infinite loading.
      // IMPORTANT: The survey is mandatory for attribution, so on timeout/error we default to "not completed"
      // to ensure the user is shown the survey rather than bypassing it.
      const timeout = setTimeout(() => {
        console.warn('Referral survey check timed out; defaulting to show survey');
        setLoading(false);
        setHasCompletedSurvey(false);
      }, 5000);

      try {
        const { data, error } = await supabase
          .from('referral_sources')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();

        if (error) {
          console.error('Error checking referral survey status:', error);
          setHasCompletedSurvey(false);
        } else {
          const completed = !!data;
          setHasCompletedSurvey(completed);
          // Cache in localStorage
          if (completed) {
            localStorage.setItem(`${SURVEY_COMPLETED_KEY}_${userId}`, 'true');
          }
        }
      } catch (error) {
        console.error('Error checking referral survey status:', error);
        setHasCompletedSurvey(false);
      } finally {
        clearTimeout(timeout);
        setLoading(false);
      }
    };

    checkSurveyStatus();
  }, [userId]);

  const markAsCompleted = () => {
    setHasCompletedSurvey(true);
    // Also store in localStorage for persistence
    if (userId) {
      localStorage.setItem(`${SURVEY_COMPLETED_KEY}_${userId}`, 'true');
    }
  };

  return { hasCompletedSurvey, loading, markAsCompleted };
};
