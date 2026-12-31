import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { requireUser, statusOf } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    // People can only delete their own account: the ID comes from their token.
    const user_id = (await requireUser(req)).id;

    console.log("Deleting account for user:", user_id);

    // Use service role client to delete user data and auth user
    const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // First, get the user's email to store in deleted_accounts
    console.log("Fetching user email...");
    const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(user_id);
    
    if (userError) {
      console.error("Error fetching user:", userError);
      throw new Error("Failed to fetch user data: " + userError.message);
    }

    const userEmail = userData?.user?.email;
    
    if (!userEmail) {
      throw new Error("Could not retrieve user email");
    }

    console.log("User email retrieved:", userEmail);

    // Store email in deleted_accounts table to prevent reuse
    console.log("Storing deleted account record...");
    const { error: insertError } = await adminClient
      .from("deleted_accounts")
      .insert({
        email: userEmail.toLowerCase(),
        original_user_id: user_id,
        reason: "User requested deletion",
      });

    if (insertError) {
      console.error("Error storing deleted account:", insertError);
      // Continue with deletion even if this fails
    }

    // Delete their uploaded videos. The bucket is public, so anything left
    // behind would stay online.
    const bucket = adminClient.storage.from("video-uploads");
    const removeFolder = async (folder: string): Promise<void> => {
      for (;;) {
        const { data: items, error } = await bucket.list(folder, { limit: 1000 });
        if (error) throw new Error("Failed to list videos: " + error.message);
        if (!items?.length) return;
        for (const item of items.filter((i) => i.id === null)) await removeFolder(`${folder}/${item.name}`);
        const files = items.filter((i) => i.id !== null).map((i) => `${folder}/${i.name}`);
        if (!files.length) return;
        const { error: removeError } = await bucket.remove(files);
        if (removeError) throw new Error("Failed to delete videos: " + removeError.message);
      }
    };
    await removeFolder(user_id);

    // Delete user data from tables
    console.log("Deleting processed_videos...");
    const { error: videosError } = await adminClient.from("processed_videos").delete().eq("user_id", user_id);
    if (videosError) console.error("Error deleting processed_videos:", videosError);
    
    console.log("Deleting credit_history...");
    const { error: creditError } = await adminClient.from("credit_history").delete().eq("user_id", user_id);
    if (creditError) console.error("Error deleting credit_history:", creditError);
    
    console.log("Deleting subscription_data...");
    const { error: subError } = await adminClient.from("subscription_data").delete().eq("user_id", user_id);
    if (subError) console.error("Error deleting subscription_data:", subError);
    
    console.log("Deleting user_roles...");
    const { error: rolesError } = await adminClient.from("user_roles").delete().eq("user_id", user_id);
    if (rolesError) console.error("Error deleting user_roles:", rolesError);
    
    console.log("Deleting scripts...");
    const { error: scriptsError } = await adminClient.from("scripts").delete().eq("user_id", user_id);
    if (scriptsError) console.error("Error deleting scripts:", scriptsError);
    
    console.log("Deleting voiceovers...");
    const { error: voiceoversError } = await adminClient.from("voiceovers").delete().eq("user_id", user_id);
    if (voiceoversError) console.error("Error deleting voiceovers:", voiceoversError);
    
    console.log("Deleting videos...");
    const { error: videosTableError } = await adminClient.from("videos").delete().eq("user_id", user_id);
    if (videosTableError) console.error("Error deleting videos:", videosTableError);
    
    console.log("Deleting profile...");
    const { error: profileError } = await adminClient.from("profiles").delete().eq("id", user_id);
    if (profileError) console.error("Error deleting profile:", profileError);

    // Delete the auth user using admin API
    console.log("Deleting auth user...");
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(user_id);

    if (deleteError) {
      console.error("Error deleting auth user:", deleteError);
      throw new Error("Failed to delete account: " + deleteError.message);
    }

    console.log("Account deleted successfully");

    return new Response(
      JSON.stringify({ success: true, message: "Account deleted successfully" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Delete account error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: statusOf(error, 400), headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
