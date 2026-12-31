import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[UNSUBSCRIBE] ${step}${detailsStr}`);
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started", { method: req.method, url: req.url });

    const url = new URL(req.url);
    const email = url.searchParams.get("email");

    // Validate we have email parameter
    if (!email) {
      logStep("No email provided");
      return new Response(JSON.stringify({ success: false, error: "No email address provided." }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    logStep("Processing unsubscribe", { email });

    let unsubscribedSomething = false;

    // 1. Delete from newsletter_subscriptions (blog subscribers)
    const { data: newsletterData, error: newsletterError } = await supabaseClient
      .from("newsletter_subscriptions")
      .delete()
      .eq("email", email.toLowerCase())
      .select();

    if (newsletterError) {
      logStep("Error deleting newsletter subscription", { error: newsletterError.message });
    } else if (newsletterData && newsletterData.length > 0) {
      logStep("Deleted from newsletter_subscriptions", { email });
      unsubscribedSomething = true;
    }

    // 2. Try to unsubscribe registered user from marketing emails
    const { data: authUsers, error: authError } = await supabaseClient.auth.admin.listUsers({
      perPage: 1000
    });

    if (authError) {
      logStep("Failed to fetch auth users", { error: authError.message });
    } else {
      const user = authUsers.users.find(u => u.email?.toLowerCase() === email.toLowerCase());

      if (user) {
        const { error: updateError } = await supabaseClient
          .from("profiles")
          .update({
            marketing_emails_enabled: false,
            unsubscribed_at: new Date().toISOString(),
          })
          .eq("id", user.id);

        if (updateError) {
          logStep("Error updating profile", { error: updateError.message });
        } else {
          logStep("Unsubscribed registered user", { userId: user.id, email });
          unsubscribedSomething = true;
        }
      }
    }

    // Always show success to prevent email enumeration
    logStep("Unsubscribe completed", { email, unsubscribedSomething });

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    logStep("Error in unsubscribe", { error: error.message });
    return new Response(JSON.stringify({ success: false, error: "We couldn't process your request. Please try again later." }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});
