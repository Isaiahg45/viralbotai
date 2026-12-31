import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { PRICES_ON_SALE } from "../_shared/prices.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Lifetime (one-time) price IDs - these use mode: "payment" instead of "subscription"
const LIFETIME_PRICE_IDS = [
  "price_1SxrI2BqaHXv2MOEfJkg05r1", // Lifetime Pro $89.99 (original)
  "price_1TDI07BqaHXv2MOEFm1nKQdO", // Lifetime Pro $39.99 (Spring Break)
  "price_1TIm7bBqaHXv2MOED0HLIbdx", // Lifetime Pro $39.99 (Easter Break)
];

// Credit pack price IDs - one-time payment, no subscription
const CREDIT_PACK_PRICE_IDS = [
  "price_1TIlQEBqaHXv2MOEIEOlMsBe", // 10 Credits for $1 (old)
  "price_1TIm1IBqaHXv2MOEPs8sqGAH", // 10 Credits for $0.99
];

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-CHECKOUT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    logStep("Function started");

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get price_id from request body
    const { price_id } = await req.json();
    if (!price_id) throw new Error("price_id is required");
    if (!PRICES_ON_SALE.includes(price_id)) throw new Error("That plan is not available.");
    logStep("Price ID received", { price_id });

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { apiVersion: "2025-08-27.basil" });
    
    // Check if customer already exists
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Existing customer found", { customerId });
    } else {
      logStep("No existing customer, will create new one");
    }

    // Determine checkout mode based on price ID
    const isLifetime = LIFETIME_PRICE_IDS.includes(price_id);
    const isCreditPack = CREDIT_PACK_PRICE_IDS.includes(price_id);
    const isOneTime = isLifetime || isCreditPack;
    const mode = isOneTime ? "payment" : "subscription";
    logStep("Checkout mode determined", { mode, isLifetime, isCreditPack });

    const sessionParams: any = {
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      // Without this, Stripe makes no customer record for one-time payments, and
      // check-subscription could never find the purchase.
      customer_creation: isOneTime && !customerId ? "always" : undefined,
      line_items: [
        {
          price: price_id,
          quantity: 1,
        },
      ],
      mode,
      success_url: `${req.headers.get("origin")}/${isCreditPack ? 'pricing?credits_success=true' : 'pricing?success=true'}`,
      cancel_url: `${req.headers.get("origin")}/pricing?canceled=true`,
      metadata: {
        user_id: user.id,
        is_lifetime: isLifetime ? "true" : "false",
        is_credit_pack: isCreditPack ? "true" : "false",
        credits_amount: isCreditPack ? "10" : "0",
      },
    };

    const session = await stripe.checkout.sessions.create(sessionParams);

    logStep("Checkout session created", { sessionId: session.id, url: session.url });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-checkout", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
