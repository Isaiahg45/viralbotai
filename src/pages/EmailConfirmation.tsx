import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Mail, ArrowLeft, RefreshCw } from 'lucide-react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import type { EmailOtpType } from '@supabase/supabase-js';

const EmailConfirmation = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const email = searchParams.get('email') || '';
  const [resending, setResending] = useState(false);
  const { toast } = useToast();
  const hasProcessedRef = useRef(false);

  // Handle email confirmation token - auto-login after confirmation
  useEffect(() => {
    if (hasProcessedRef.current) return;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');
    const hashType = hashParams.get('type');

    const code = searchParams.get('code');
    const tokenHash = searchParams.get('token_hash') || searchParams.get('token');
    const queryType = searchParams.get('type');
    const type = (queryType || hashType) as EmailOtpType | null;

    // Some confirmation flows just include a success flag, without a session.
    // In that case, send the user to sign in instead of leaving them on this page.
    const confirmed = searchParams.get('confirmed') === 'true';
    if (confirmed && !code && !tokenHash && !(accessToken && refreshToken)) {
      hasProcessedRef.current = true;
      toast({
        title: 'Email confirmed',
        description: 'Your account is verified. Please sign in to continue.',
      });
      navigate('/auth', { replace: true });
      return;
    }

    // Nothing to process: user is just viewing the “check your email” page.
    if (!code && !tokenHash && !(accessToken && refreshToken)) return;

    hasProcessedRef.current = true;

    const confirm = async () => {
      try {
        // Newer Supabase flows redirect back with a `code` param.
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        }
        // Some flows use token_hash + type.
        else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          if (error) throw error;
        }
        // Legacy implicit flow returns tokens in the URL hash.
        else if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          if (error) throw error;
        }

        // Ensure the session is actually established before navigating into protected routes.
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session?.user) {
          throw new Error('Confirmation succeeded but no session was created. Please sign in.');
        }

        toast({
          title: 'Welcome to ViralBot AI! 🎉',
          description: "Your account has been confirmed. Let's get started!",
        });
        // Go straight to dashboard - referral survey + onboarding tour will show there.
        navigate('/dashboard', { replace: true });
      } catch (err: any) {
        const message = err?.message || 'There was an issue confirming your account. Please try signing in.';

        console.error('Confirmation error:', err);
        toast({
          title: 'Confirmation Error',
          description: message,
          variant: 'destructive',
        });
        navigate('/auth', { replace: true });
      }
    };

    confirm();
  }, [navigate, searchParams, toast]);

  const handleResendConfirmation = async () => {
    if (!email) {
      toast({
        title: "Error",
        description: "Email not found. Please go back and sign up again.",
        variant: "destructive",
      });
      return;
    }

    setResending(true);
    
    try {
      const { error } = await supabase.functions.invoke('resend-confirmation', { body: { email } });

      if (error) throw error;

      toast({
        title: "Confirmation Email Sent!",
        description: "We've sent another confirmation email to your inbox.",
      });
    } catch (error: any) {
      const message = error.message || 'Failed to resend confirmation email. Please try again.';

      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setResending(false);
    }
  };

  // Just show the "check your email" page - no loading spinner
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-4 mb-8">
          <Link to="/auth">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Sign In
            </Button>
          </Link>
        </div>

        <Card className="p-8 bg-card/50 backdrop-blur-sm border-primary/10 text-center">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <Mail className="w-8 h-8 text-primary" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold mb-4">
            Check Your <span className="bg-gradient-primary bg-clip-text text-transparent">Email</span>
          </h1>
          
          <p className="text-muted-foreground mb-6 leading-relaxed">
            We've sent a confirmation email to{' '}
            <span className="font-medium text-foreground">{email}</span>
          </p>
          
          <p className="text-sm text-muted-foreground mb-8">
            Click the link in the email to verify your account. You'll be automatically signed in!
          </p>

          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Didn't receive the email? Check your spam folder or resend it.
            </p>
            
            <Button 
              variant="outline" 
              onClick={handleResendConfirmation}
              disabled={resending}
              className="w-full"
            >
              {resending ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Resend Confirmation Email
                </>
              )}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default EmailConfirmation;
