import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "npm:resend@2.0.0";
import { HttpError, isServiceCall, statusOf } from "../_shared/auth.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Called by a database webhook, which must send the service role key.
    if (!isServiceCall(req)) throw new HttpError(403, "Forbidden");
    const webhook = await req.json();

    // Check if this is a user signup event
    if (webhook.type === 'user.created' && webhook.record?.email) {
      const email = webhook.record.email;

      // Prefer the redirect_to captured during signUp so the user lands back inside the app.
      const redirectTo = webhook.record.email_redirect_to
        || `https://viralbotai.app/email-confirmation?email=${encodeURIComponent(email)}`;

      // Generate a correct Supabase confirmation link (avoids malformed links that verify but don't establish a session).
      const supabaseAdmin = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );

      const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
        type: 'signup',
        email,
        options: { redirectTo },
      });

      if (linkError) {
        console.error('Error generating confirmation link:', linkError);
        return new Response(JSON.stringify({ error: linkError.message }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      }

      const actionLink = linkData.properties?.action_link;
      if (!actionLink) {
        console.error('Missing action_link on generated confirmation link');
        return new Response(JSON.stringify({ error: 'Failed to generate confirmation link' }), {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      }

      // Send confirmation email using Resend
      const emailResponse = await resend.emails.send({
        from: "ViralBot AI <onboarding@resend.dev>",
        to: [email],
        subject: "Confirm your email address",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Welcome to ViralBot AI!</h2>
            <p>Thank you for signing up! Please click the link below to confirm your email address and complete your registration.</p>
            <div style="margin: 30px 0;">
              <a href="${actionLink}" 
                 style="background-color: #0066cc; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Confirm Email Address
              </a>
            </div>
            <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #666;">${actionLink}</p>
            <p style="color: #888; font-size: 14px; margin-top: 30px;">
              If you didn't create an account, you can safely ignore this email.
            </p>
          </div>
        `,
      });

      if (emailResponse.error) {
        console.error("Error sending confirmation email:", emailResponse.error);
        return new Response(JSON.stringify({ error: "Failed to send confirmation email" }), {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      }

      console.log("Confirmation email sent successfully to:", email);
    }

    return new Response(
      JSON.stringify({ message: "Webhook processed successfully" }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error("Error in send-confirmation-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: statusOf(error, 500),
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);