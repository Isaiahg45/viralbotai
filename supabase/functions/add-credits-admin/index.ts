import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    // Verify JWT and check if user is admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    // Check if user has admin role
    const { data: isAdmin, error: roleError } = await supabaseClient
      .rpc('is_admin');
    
    if (roleError || !isAdmin) {
      throw new Error("Forbidden: Admin access required");
    }

    const { email, amount, description, mode = 'add' } = await req.json();

    if (!email || !amount) {
      throw new Error("Email and amount are required");
    }

    // Get user by email
    const { data: userData, error: userError } = await supabaseClient.auth.admin.listUsers();
    
    if (userError) {
      throw new Error(`Failed to get users: ${userError.message}`);
    }

    const user = userData.users.find(u => u.email === email);
    
    if (!user) {
      throw new Error(`User with email ${email} not found`);
    }

    if (mode === 'set') {
      // Set credits directly
      const { error: updateError } = await supabaseClient
        .from('profiles')
        .update({ credits: amount, updated_at: new Date().toISOString() })
        .eq('id', user.id);

      if (updateError) {
        throw new Error(`Failed to set credits: ${updateError.message}`);
      }

      // Log the transaction
      const { error: historyError } = await supabaseClient
        .from('credit_history')
        .insert({
          user_id: user.id,
          amount: amount,
          description: description || 'Admin set credits'
        });

      if (historyError) {
        console.error('Failed to log credit history:', historyError);
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: `Set credits to ${amount} for ${email}`,
          userId: user.id 
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    // Add credits (existing behavior)
    const { error: creditsError } = await supabaseClient.rpc('add_credits', {
      user_id: user.id,
      amount: amount,
      description: description || 'Admin added credits'
    });

    if (creditsError) {
      throw new Error(`Failed to add credits: ${creditsError.message}`);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Added ${amount} credits to ${email}`,
        userId: user.id 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error adding credits:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
