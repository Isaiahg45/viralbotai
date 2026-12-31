import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { PRICES_ON_SALE } from "../_shared/prices.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[UPGRADE-SUBSCRIPTION] ${step}${detailsStr}`);
};

// Price IDs ordered by tier (lowest to highest) - NEW PRICING
const PRICE_ORDER: Record<string, number> = {
  "price_1SrRFcBqaHXv2MOEHAqRk0Mr": 1,   // Pro ($3.99)
  "price_1SvmrgBqaHXv2MOEuoATaxUB": 1,   // Pro ($9.99)
  "price_1SrRFgBqaHXv2MOEqi7RF2s3": 2,   // Enterprise ($49.99)
  "price_1SrRFdBqaHXv2MOE6OA3DiAL": 1,   // Pro Annual
  "price_1SvmtFBqaHXv2MOElMs36RfQ": 1,   // Pro Annual ($95.50)
  "price_1SrRFhBqaHXv2MOEy6OMk7oD": 2,   // Enterprise Annual
};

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
    if (!authHeader) throw new Error("No authorization header provided");
    
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get the new price_id from request body
    const { price_id: newPriceId } = await req.json();
    if (!newPriceId) throw new Error("price_id is required");
    if (!PRICES_ON_SALE.includes(newPriceId)) throw new Error("That plan is not available.");
    logStep("New price ID received", { newPriceId });

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Find the customer
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    if (customers.data.length === 0) {
      throw new Error("No Stripe customer found. Please start a new subscription.");
    }
    const customerId = customers.data[0].id;
    logStep("Found customer", { customerId });

    // Get all subscriptions for this customer (active only)
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 10,
    });

    logStep("Found subscriptions", { count: subscriptions.data.length });

    if (subscriptions.data.length === 0) {
      throw new Error("No active subscription found. Please start a new subscription.");
    }

    // If there are multiple subscriptions, we need to consolidate to just one
    // Keep the most recent one and cancel the others
    let primarySubscription = subscriptions.data[0];
    
    if (subscriptions.data.length > 1) {
      logStep("Multiple subscriptions found, consolidating...");
      
      // Sort by created date, keep the most recent
      const sorted = subscriptions.data.sort((a, b) => b.created - a.created);
      primarySubscription = sorted[0];
      
      // Cancel all other subscriptions immediately
      for (let i = 1; i < sorted.length; i++) {
        logStep("Canceling duplicate subscription", { subscriptionId: sorted[i].id });
        await stripe.subscriptions.cancel(sorted[i].id);
      }
    }

    const subscriptionId = primarySubscription.id;
    const subscriptionItemId = primarySubscription.items.data[0].id;
    const currentPriceId = primarySubscription.items.data[0].price.id;
    
    logStep("Current subscription details", { 
      subscriptionId, 
      subscriptionItemId, 
      currentPriceId 
    });

    // Check if this is an upgrade or downgrade
    const currentTierOrder = PRICE_ORDER[currentPriceId] || 0;
    const newTierOrder = PRICE_ORDER[newPriceId] || 0;
    const isUpgrade = newTierOrder > currentTierOrder;
    const isDowngrade = newTierOrder < currentTierOrder;
    
    logStep("Plan change direction", { 
      currentTierOrder, 
      newTierOrder, 
      isUpgrade, 
      isDowngrade 
    });

    if (currentPriceId === newPriceId) {
      return new Response(JSON.stringify({ 
        success: true, 
        message: "Already on this plan" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Update the subscription - replace the current item with the new price
    // This is the key: we UPDATE the existing subscription, not create a new one
    // Use 'always_invoice' for upgrades to charge immediately
    const updatedSubscription = await stripe.subscriptions.update(subscriptionId, {
      items: [
        {
          id: subscriptionItemId,
          deleted: true, // Remove the old price
        },
        {
          price: newPriceId, // Add the new price
        },
      ],
      proration_behavior: isUpgrade ? 'always_invoice' : 'none', // Charge immediately for upgrades
      payment_behavior: 'error_if_incomplete', // Fail if payment doesn't go through
    });

    logStep("Subscription updated successfully", { 
      subscriptionId: updatedSubscription.id,
      newStatus: updatedSubscription.status,
      newPriceId: updatedSubscription.items.data[0]?.price.id
    });

    return new Response(JSON.stringify({ 
      success: true,
      subscription_id: updatedSubscription.id,
      is_upgrade: isUpgrade,
      is_downgrade: isDowngrade,
      message: isUpgrade 
        ? "Plan upgraded successfully! You've been charged the prorated difference."
        : "Plan changed successfully!"
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in upgrade-subscription", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
