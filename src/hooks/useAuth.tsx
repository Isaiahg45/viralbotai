import React, { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { isEnterpriseTier } from '@/lib/constants';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  subscriptionData: SubscriptionData | null;
  credits: number;
  loading: boolean;
  signUp: (email: string, password: string, displayName?: string, username?: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<{ error: any }>;
  checkSubscription: () => Promise<void>;
  refreshCredits: () => Promise<void>;
  deductCredits: (amount: number, description?: string) => Promise<boolean>;
  claimMonthlyCredits: () => Promise<boolean>;
  canReceiveMonthlyCredits: () => Promise<boolean>;
}

interface Profile {
  id: string;
  username?: string;
  display_name?: string;
  avatar_url?: string;
  credits: number;
  created_at: string;
  updated_at: string;
  onboarding_completed?: boolean;
}

interface SubscriptionData {
  subscribed: boolean;  
  product_id: string | null;
  subscription_end: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = React.useState<User | null>(null);
  const [session, setSession] = React.useState<Session | null>(null);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [subscriptionData, setSubscriptionData] = React.useState<SubscriptionData | null>(null);
  const [credits, setCredits] = React.useState<number>(0);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();

  const silentLocalSignOut = async () => {
    // Clear local state immediately
    setUser(null);
    setSession(null);
    setProfile(null);
    setCredits(0);
    setSubscriptionData(null);

    // Clear persisted session even if server-side session is already gone
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch (e) {
      // Ignore - local state already cleared
      console.log('[useAuth] silentLocalSignOut ignored error:', e);
    }
  };

  const fetchProfile = async (userId: string) => {
    try {
      console.log('[useAuth] Fetching profile for user:', userId);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('[useAuth] Error fetching profile:', error);
        // If profile doesn't exist, try to create one
        if (error.code === 'PGRST116') {
          console.log('[useAuth] Profile not found, creating one...');
          const { data: newProfile, error: createError } = await supabase
            .from('profiles')
            .insert({ id: userId, credits: 15 })
            .select()
            .single();
          
          if (createError) {
            console.error('[useAuth] Error creating profile:', createError);
            return;
          }
          console.log('[useAuth] Created new profile:', newProfile);
          setProfile(newProfile);
          setCredits(newProfile.credits || 0);
        }
        return;
      }

      console.log('[useAuth] Profile fetched successfully:', data);
      setProfile(data);
      setCredits(data.credits || 0);
    } catch (error) {
      console.error('[useAuth] Unexpected error fetching profile:', error);
    }
  };

  const checkSubscription = async (sessionOverride?: Session | null) => {
    const activeSession = sessionOverride ?? session;
    
    if (!activeSession?.access_token) {
      console.log('[useAuth] No session token, skipping subscription check');
      return;
    }
    
    try {
      console.log('[useAuth] Checking subscription...');
      const { data, error } = await supabase.functions.invoke('check-subscription', {
        headers: {
          Authorization: `Bearer ${activeSession.access_token}`,
        },
      });

      console.log('[useAuth] Subscription check response:', { data, error });

      // Check if session is expired (can be in data.error or in error object)
      const sessionExpired = data?.error === 'Session expired' || 
                             data?.error === 'Not authenticated' ||
                             error?.message?.includes('401') ||
                             (error as any)?.context?.status === 401;

      if (sessionExpired) {
        console.log('[useAuth] Session expired, clearing local session');
        await silentLocalSignOut();
        return;
      }

      if (error) {
        console.error('[useAuth] Subscription check error:', error);
        setSubscriptionData({
          subscribed: false,
          product_id: null,
          subscription_end: null,
        });
        return;
      }

      const newSubscriptionData = {
        subscribed: data?.subscribed || false,
        product_id: data?.product_id || null,
        subscription_end: data?.subscription_end || null,
      };
      
      console.log('[useAuth] Setting subscription data:', newSubscriptionData);
      setSubscriptionData(newSubscriptionData);
    } catch (error) {
      console.error('[useAuth] Error checking subscription:', error);
      setSubscriptionData({
        subscribed: false,
        product_id: null,
        subscription_end: null,
      });
    }
  };

  React.useEffect(() => {
    // Simple auth state listener - no complex validation that can hang
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('[useAuth] Auth state changed:', event, session?.user?.email);

        // Update state synchronously
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
        
        // Track login when user signs in
        if (event === 'SIGNED_IN' && session?.user) {
          supabase.from('user_logins').insert({ user_id: session.user.id }).then(() => {});
        }
        
        // Fetch profile and subscription in background (non-blocking)
        if (session?.user) {
          fetchProfile(session.user.id);
          checkSubscription(session);
        } else {
          setSubscriptionData(null);
          setProfile(null);
          setCredits(0);
        }
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('[useAuth] Initial session check:', session?.user?.email);
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      
      if (session?.user) {
        fetchProfile(session.user.id);
        checkSubscription(session);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, displayName?: string, username?: string) => {
    try {
      // Validate password strength
      if (password.length < 8) {
        const error = { message: "Password must be at least 8 characters long" };
        toast({
          title: "Sign Up Error",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      }
      
      if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
        const error = { message: "Password must contain at least one uppercase letter, one lowercase letter, and one number" };
        toast({
          title: "Sign Up Error",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      }

      // Redirect to our confirmation handler so users land inside the app after verifying
      const redirectUrl = `${window.location.origin}/email-confirmation?email=${encodeURIComponent(email)}`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            display_name: displayName || username || email.split('@')[0],
            username: username
          }
        }
      });

      if (error) {
        // Log failed registration attempt for security monitoring
        console.warn('Failed registration attempt:', { email, timestamp: new Date().toISOString(), error: error.message });
        
        // Handle specific error for existing user
        const errorMessage = error.message.includes('User already registered') || 
                            error.message.includes('already registered') ||
                            error.message.includes('email address is already in use')
                            ? "Email already registered. Please sign in instead."
                            : error.message;
        
        toast({
          title: "Sign Up Error",
          description: errorMessage,
          variant: "destructive",
        });
        return { error };
      }
      
      // Check if the user already exists (Supabase returns empty identities for existing users)
      if (data?.user && data.user.identities && data.user.identities.length === 0) {
        const alreadyRegisteredError = { message: "Email already registered. Please sign in instead." };
        toast({
          title: "Sign Up Error",
          description: alreadyRegisteredError.message,
          variant: "destructive",
        });
        return { error: alreadyRegisteredError };
      }
      
      // Log successful registration for security monitoring
      console.log('User registration successful:', { email, timestamp: new Date().toISOString() });
      
      // Send welcome email (non-blocking so signup never “hangs”)
      supabase.functions
        .invoke('send-welcome-email', { body: { email, user_id: null } })
        .then(({ error }) => {
          if (error) console.warn('Welcome email failed:', error);
        })
        .catch((e) => console.warn('Welcome email failed:', e));
      
      toast({
        title: "Account Created!",
        description: "Please check your email to confirm your account.",
      });

      return { error: null };
    } catch (error: any) {
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        // Provide more user-friendly error messages
        let errorMessage = error.message;
        if (error.message.includes('Invalid login credentials')) {
          errorMessage = "Invalid email or password. Please check your credentials and try again.";
        }
        
        toast({
          title: "Sign In Error",
          description: errorMessage,
          variant: "destructive",
        });
      }

      return { error };
    } catch (error: any) {
      console.error('Network error during sign in:', error);
      toast({
        title: "Connection Error",
        description: "Failed to connect to authentication service. Please check your internet connection and try again.",
        variant: "destructive",
      });
      return { error };
    }
  };

  const signOut = async () => {
    try {
      // Clear local state immediately
      setUser(null);
      setSession(null);
      setProfile(null);
      setCredits(0);
      setSubscriptionData(null);
      
      await supabase.auth.signOut();
      
      toast({
        title: "Signed Out",
        description: "You have been successfully signed out.",
      });
    } catch (error: any) {
      toast({
        title: "Sign Out Error",
        description: "There was an error signing out.",
        variant: "destructive",
      });
    }
  };

  const signInWithGoogle = async () => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl
        }
      });
      return { error };
    } catch (error) {
      console.error('Google sign in error:', error);
      return { error };
    }
  };

  const refreshCredits = async () => {
    if (!user) return;
    await fetchProfile(user.id);
  };

  const deductCredits = async (amount: number, description: string = 'Credit deduction') => {
    if (!user) return false;
    
    // Enterprise users have unlimited credits - no deduction needed
    if (isEnterpriseTier(subscriptionData?.product_id)) {
      console.log('Enterprise user - skipping credit deduction');
      return true;
    }
    
    try {
      const { data, error } = await supabase.rpc('deduct_credits', {
        user_id: user.id,
        amount: amount,
        description: description
      });

      if (error) {
        console.error('Error deducting credits:', error);
        return false;
      }

      if (data) {
        // Refresh credits after successful deduction
        await refreshCredits();
        return true;
      } else {
        // Insufficient credits
        return false;
      }
    } catch (error) {
      console.error('Unexpected error deducting credits:', error);
      return false;
    }
  };

  const claimMonthlyCredits = async (): Promise<boolean> => {
    if (!user) return false;
    
    try {
      const { data, error } = await supabase.rpc('claim_monthly_credits', {
        user_id: user.id
      });
      
      if (error) {
        console.error('Error claiming monthly credits:', error);
        return false;
      }
      
      if (data) {
        await refreshCredits();
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error claiming monthly credits:', error);
      return false;
    }
  };

  const canReceiveMonthlyCredits = async (): Promise<boolean> => {
    if (!user) return false;
    
    try {
      const { data, error } = await supabase.rpc('can_receive_monthly_credits', {
        user_id: user.id
      });
      
      if (error) {
        console.error('Error checking monthly credits eligibility:', error);
        return false;
      }
      
      return data || false;
    } catch (error) {
      console.error('Error checking monthly credits eligibility:', error);
      return false;
    }
  };

  // Automatically try to claim monthly credits for free users
  const tryAutoClaimMonthlyCredits = async (userId: string, sessionOverride?: Session | null) => {
    const activeSession = sessionOverride ?? session;
    
    // Don't attempt if no valid session
    if (!activeSession?.access_token) return;
    
    try {
      // Check subscription status first
      const { data: subData } = await supabase.functions.invoke('check-subscription', {
        headers: {
          Authorization: `Bearer ${activeSession.access_token}`,
        },
      });
      
      // Only auto-claim for free users
      if (!subData?.subscribed) {
        const { data: canClaim } = await supabase.rpc('can_receive_monthly_credits', {
          user_id: userId
        });
        
        if (canClaim) {
          const { data: claimed } = await supabase.rpc('claim_monthly_credits', {
            user_id: userId
          });
          
          if (claimed) {
            await fetchProfile(userId);
            toast({
              title: "Monthly Credits Claimed!",
              description: "You've received your free credits for this month.",
              duration: 5000,
            });
          }
        }
      }
    } catch (error) {
      // Silently fail - don't show error for automatic claim attempts
      console.log('Auto-claim monthly credits skipped:', error);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      subscriptionData,
      credits,
      loading,
      signUp,
      signIn,
      signOut,
      signInWithGoogle,
      checkSubscription,
      refreshCredits,
      deductCredits,
      claimMonthlyCredits,
      canReceiveMonthlyCredits,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};