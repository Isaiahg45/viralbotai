import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Plan names for payment confirmation emails - ALL PRODUCTS
const PLAN_NAMES: Record<string, string> = {
  "prod_Tta1SjbGOkMC9Y": "Pro",              // Monthly Pro
  "prod_UBR6V6RBbFuU8C": "Pro",              // Free Pro (partners)
  "prod_UEAKd4kTfxFQ7v": "Pro",              // Annual Pro
  "prod_TvijNGx6gZshVh": "Lifetime Pro",     // Original Lifetime
  "prod_UEAQxZzRuMKlit": "Lifetime Pro",     // Spring Break Lifetime
  "prod_UHKnnaVa4lTO3F": "Lifetime Pro",     // Easter Break Lifetime
  "prod_Tp5QE3xtAxkWBk": "Enterprise",       // Monthly Enterprise
  "prod_UEAKZBKFT6QnJ8": "Enterprise",       // Annual Enterprise
};

const PRICE_AMOUNTS: Record<string, { amount: number; currency: string }> = {
  "price_1SvmrgBqaHXv2MOEuoATaxUB": { amount: 999, currency: "USD" },   // Pro monthly
  "price_1TFi06BqaHXv2MOE5YFtXaDS": { amount: 11988, currency: "USD" }, // Pro annual
  "price_1TIm7bBqaHXv2MOED0HLIbdx": { amount: 3999, currency: "USD" }, // Easter Lifetime
  "price_1SrRFgBqaHXv2MOEqi7RF2s3": { amount: 4999, currency: "USD" },  // Enterprise monthly
  "price_1TFi07BqaHXv2MOEELhOBe9u": { amount: 59988, currency: "USD" }, // Enterprise annual
};

const PRODUCT_CREDITS: Record<string, number> = {
  "prod_Tta1SjbGOkMC9Y": 100,      // Pro
  "prod_UBR6V6RBbFuU8C": 100,      // Free Pro
  "prod_UEAKd4kTfxFQ7v": 100,      // Annual Pro
  "prod_TvijNGx6gZshVh": 100,      // Lifetime Pro
  "prod_UEAQxZzRuMKlit": 100,      // Spring Break Lifetime
  "prod_UHKnnaVa4lTO3F": 100,      // Easter Break Lifetime
  "prod_Tp5QE3xtAxkWBk": 999999,   // Enterprise
  "prod_UEAKZBKFT6QnJ8": 999999,   // Annual Enterprise
};

const CREDIT_LIMITS: Record<string, number> = {
  "prod_Tta1SjbGOkMC9Y": 100,
  "prod_UBR6V6RBbFuU8C": 100,
  "prod_UEAKd4kTfxFQ7v": 100,
  "prod_TvijNGx6gZshVh": 100,
  "prod_UEAQxZzRuMKlit": 100,
  "prod_UHKnnaVa4lTO3F": 100,
  "prod_Tp5QE3xtAxkWBk": 999999,
  "prod_UEAKZBKFT6QnJ8": 999999,
};

const PRODUCT_TIER_ORDER: Record<string, number> = {
  "prod_Tta1SjbGOkMC9Y": 1,      // Pro
  "prod_UBR6V6RBbFuU8C": 1,      // Free Pro
  "prod_UEAKd4kTfxFQ7v": 1,      // Annual Pro
  "prod_TvijNGx6gZshVh": 1,      // Lifetime Pro
  "prod_UEAQxZzRuMKlit": 1,      // Spring Break Lifetime
  "prod_UHKnnaVa4lTO3F": 1,      // Easter Break Lifetime
  "prod_Tp5QE3xtAxkWBk": 2,      // Enterprise
  "prod_UEAKZBKFT6QnJ8": 2,      // Annual Enterprise
};

const ENTERPRISE_PRODUCT_IDS = ["prod_Tp5QE3xtAxkWBk", "prod_UEAKZBKFT6QnJ8"];
const LIFETIME_PRODUCT_IDS = ["prod_TvijNGx6gZshVh", "prod_UEAQxZzRuMKlit", "prod_UHKnnaVa4lTO3F"];

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

// Helper to check for manually-granted DB subscriptions
async function checkManualSubscription(supabaseClient: any, userId: string) {
  const { data: manualSub } = await supabaseClient
    .from('subscription_data')
    .select('subscribed, product_id, subscription_end')
    .eq('user_id', userId)
    .single();
  
  if (manualSub?.subscribed && manualSub?.subscription_end && new Date(manualSub.subscription_end) > new Date()) {
    logStep("Manual subscription found in DB, preserving it", { 
      product_id: manualSub.product_id, 
      subscription_end: manualSub.subscription_end 
    });
    return manualSub;
  }
  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      logStep("No authorization header - user not logged in");
      return new Response(JSON.stringify({ subscribed: false, error: "Not authenticated" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    logStep("Authenticating user with token");
    
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError || !userData.user?.email) {
      logStep("Auth failed - session missing or expired", { error: userError?.message });
      return new Response(JSON.stringify({ subscribed: false, error: "Session expired" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }
    const user = userData.user;
    logStep("User authenticated", { userId: user.id, email: user.email });

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    
    if (customers.data.length === 0) {
      logStep("No Stripe customer found, checking for manual DB subscription");
      
      // Check if user has a manually-granted subscription in the DB
      const manualSub = await checkManualSubscription(supabaseClient, user.id);
      if (manualSub) {
        return new Response(JSON.stringify({
          subscribed: true,
          product_id: manualSub.product_id,
          subscription_end: manualSub.subscription_end,
          is_lifetime: false
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
      
      const { data: result, error: rpcError } = await supabaseClient.rpc('process_subscription_update', {
        p_user_id: user.id,
        p_subscribed: false,
        p_product_id: null,
        p_subscription_end: null,
        p_credits_to_add: 0,
        p_is_downgrade: false,
        p_from_enterprise: false,
        p_new_credit_limit: 25
      });
      
      if (rpcError) {
        logStep("Error in subscription update", { error: rpcError.message });
      } else {
        logStep("Subscription update completed", { result });
      }
      
      return new Response(JSON.stringify({ subscribed: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found Stripe customer", { customerId });

    // First check for active subscriptions
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });
    const hasActiveSub = subscriptions.data.length > 0;
    let productId: string | null = null;
    let subscriptionEnd: string | null = null;
    let isLifetime = false;
    let hasManualSub = false;

    // One-time purchases: lifetime plans and credit packs.
    const checkoutSessions = await stripe.checkout.sessions.list({
      customer: customerId,
      status: "complete",
      limit: 100,
      expand: ["data.payment_intent.latest_charge"],
    });
    const refundedProducts: string[] = [];

    for (const checkout of checkoutSessions.data) {
      if (checkout.mode !== "payment" || checkout.payment_status !== "paid") continue;
      if (checkout.metadata?.user_id && checkout.metadata.user_id !== user.id) continue;
      const refunded = (checkout.payment_intent as any)?.latest_charge?.refunded === true;

      if (checkout.metadata?.is_credit_pack === "true") {
        if (refunded) continue;
        // Safe to repeat: the database pays out each purchase once.
        const { error } = await supabaseClient.rpc("grant_credit_pack", {
          p_session_id: checkout.id,
          p_user_id: user.id,
          p_credits: 10,
        });
        if (error) logStep("Could not add credit pack", { error: error.message, sessionId: checkout.id });
        continue;
      }

      if (hasActiveSub || isLifetime) continue;
      const lineItems = await stripe.checkout.sessions.listLineItems(checkout.id, { limit: 5 });
      const lifetimeProduct = lineItems.data
        .map((item: any) => item.price?.product as string)
        .find((id: string) => LIFETIME_PRODUCT_IDS.includes(id));
      if (!lifetimeProduct) continue;
      if (refunded) {
        refundedProducts.push(lifetimeProduct);
        continue;
      }
      productId = lifetimeProduct;
      isLifetime = true;
      subscriptionEnd = new Date("2099-12-31T23:59:59Z").toISOString();
      logStep("Lifetime purchase found!", { productId, sessionId: checkout.id });
    }

    if (hasActiveSub) {
      const subscription = subscriptions.data[0];
      logStep("Subscription details", { 
        subscriptionId: subscription.id, 
        currentPeriodEnd: subscription.current_period_end,
        status: subscription.status 
      });
      
      // Newer Stripe versions keep this date on the subscription item.
      const periodEnd = (subscription as any).current_period_end ?? (subscription.items.data[0] as any)?.current_period_end;
      if (typeof periodEnd === 'number') {
        subscriptionEnd = new Date(periodEnd * 1000).toISOString();
        logStep("Subscription end date calculated", { subscriptionEnd });
      }
      
      productId = subscription.items.data[0]?.price?.product as string || null;
      logStep("Determined subscription tier", { productId });

      const { data: existingSubData } = await supabaseClient
        .from('subscription_data')
        .select('product_id, subscribed')
        .eq('user_id', user.id)
        .single();
      
      const previousProductId = existingSubData?.product_id;
      const wasSubscribed = existingSubData?.subscribed || false;
      
      const previousTier = previousProductId ? (PRODUCT_TIER_ORDER[previousProductId] || 0) : 0;
      const newTier = productId ? (PRODUCT_TIER_ORDER[productId] || 0) : 0;
      const isUpgrade = !wasSubscribed || newTier > previousTier;
      const isDowngrade = wasSubscribed && newTier < previousTier;
      const isFromEnterprise = ENTERPRISE_PRODUCT_IDS.includes(previousProductId || '');
      
      logStep("Plan change analysis", { 
        previousProductId, productId, previousTier, newTier, 
        isUpgrade, isDowngrade, isFromEnterprise, wasSubscribed 
      });

      let creditsToAdd = 0;
      let newCreditLimit = 0;
      
      if (isUpgrade && productId) {
        creditsToAdd = PRODUCT_CREDITS[productId] || 0;
        logStep("Upgrade detected - will add credits", { creditsToAdd });
      } else if (isDowngrade && productId) {
        newCreditLimit = CREDIT_LIMITS[productId] || 75;
        logStep("Downgrade detected - will cap/reset credits", { newCreditLimit, isFromEnterprise });
      }

      const { data: creditResult, error: creditError } = await supabaseClient.rpc('process_subscription_update', {
        p_user_id: user.id,
        p_subscribed: hasActiveSub,
        p_product_id: productId,
        p_subscription_end: subscriptionEnd,
        p_credits_to_add: creditsToAdd,
        p_is_downgrade: isDowngrade,
        p_from_enterprise: isFromEnterprise,
        p_new_credit_limit: newCreditLimit
      });
      
      if (creditError) {
        logStep("Error in atomic subscription update", { error: creditError.message });
      } else {
        logStep("Atomic subscription update completed", { result: creditResult });
        
        if ((creditResult?.is_new_subscription || creditResult?.is_plan_change) && isUpgrade && productId) {
          logStep("Sending payment confirmation email");
          
          const subscription = subscriptions.data[0];
          const amount = subscription.items.data[0]?.price?.unit_amount || 0;
          const currency = subscription.items.data[0]?.price?.currency || 'usd';
          
          const { data: profileData } = await supabaseClient
            .from('profiles')
            .select('display_name')
            .eq('id', user.id)
            .single();
          
          try {
            const paymentEmailResponse = await fetch(
              `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-payment-confirmation`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
                },
                body: JSON.stringify({
                  email: user.email,
                  user_name: profileData?.display_name || '',
                  product_id: productId,
                  amount: amount,
                  currency: currency.toUpperCase(),
                }),
              }
            );
            
            if (paymentEmailResponse.ok) {
              logStep("Payment confirmation email sent successfully");
            } else {
              const errorText = await paymentEmailResponse.text();
              logStep("Failed to send payment confirmation email", { error: errorText });
            }
          } catch (emailError: any) {
            logStep("Error sending payment confirmation email", { error: emailError.message });
          }
        }
      }
    } else if (isLifetime && productId) {
      logStep("Processing lifetime purchase subscription data");
      
      const { data: creditResult, error: creditError } = await supabaseClient.rpc('process_subscription_update', {
        p_user_id: user.id,
        p_subscribed: true,
        p_product_id: productId,
        p_subscription_end: subscriptionEnd,
        p_credits_to_add: PRODUCT_CREDITS[productId] || 100,
        p_is_downgrade: false,
        p_from_enterprise: false,
        p_new_credit_limit: 0
      });
      
      if (creditError) {
        logStep("Error in lifetime subscription update", { error: creditError.message });
      } else {
        logStep("Lifetime subscription update completed", { result: creditResult });

        if (creditResult?.is_new_subscription) {
          const { data: profileData } = await supabaseClient
            .from('profiles')
            .select('display_name')
            .eq('id', user.id)
            .single();
          
          try {
            const paymentEmailResponse = await fetch(
              `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-payment-confirmation`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
                },
                body: JSON.stringify({
                  email: user.email,
                  user_name: profileData?.display_name || '',
                  product_id: productId,
                  amount: 8999,
                  currency: 'USD',
                }),
              }
            );
            
            if (paymentEmailResponse.ok) {
              logStep("Lifetime payment confirmation email sent successfully");
            } else {
              const errorText = await paymentEmailResponse.text();
              logStep("Failed to send lifetime payment email", { error: errorText });
            }
          } catch (emailError: any) {
            logStep("Error sending lifetime payment email", { error: emailError.message });
          }
        }
      }
    } else {
      logStep("No active Stripe subscription or lifetime purchase, checking for manual DB subscription");
      
      // Check if user has a manually-granted subscription in the DB before overwriting
      const manualSub = await checkManualSubscription(supabaseClient, user.id);
      // A refunded lifetime plan is still in our database, but it isn't a gift.
      if (manualSub && !refundedProducts.includes(manualSub.product_id)) {
        productId = manualSub.product_id;
        subscriptionEnd = manualSub.subscription_end;
        hasManualSub = true;
      } else {
        const { data: result, error: rpcError } = await supabaseClient.rpc('process_subscription_update', {
          p_user_id: user.id,
          p_subscribed: false,
          p_product_id: null,
          p_subscription_end: null,
          p_credits_to_add: 0,
          p_is_downgrade: false,
          p_from_enterprise: false,
          p_new_credit_limit: 25
        });
        
        if (rpcError) {
          logStep("Error in subscription update", { error: rpcError.message });
        } else {
          logStep("Subscription data updated", { result });
        }
      }
    }

    return new Response(JSON.stringify({
      subscribed: hasActiveSub || isLifetime || hasManualSub,
      product_id: productId,
      subscription_end: subscriptionEnd,
      is_lifetime: isLifetime
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in check-subscription", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
