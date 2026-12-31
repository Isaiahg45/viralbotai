import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ResendConfirmationRequest {
  email: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email }: ResendConfirmationRequest = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Email is required" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log('Resending confirmation email to:', email);

    // Initialize Supabase client with service role key for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // One email a minute and five a day, so nobody can flood an inbox.
    const { data: maySend, error: limitError } = await supabaseAdmin.rpc("claim_email_slot", { p_email: email });
    if (limitError) throw new Error(limitError.message);
    if (!maySend) {
      return new Response(
        JSON.stringify({ error: "Please wait a minute before asking for another email." }),
        { status: 429, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Generate a new confirmation link
    // The link carries a sign-in token, so it may only ever point at our own sites.
    const allowedOrigins = [
      'https://viralbotai.app',
      'https://www.viralbotai.app',
    ];
    const requestOrigin = req.headers.get('origin') ?? '';
    const origin = allowedOrigins.includes(requestOrigin) ? requestOrigin : allowedOrigins[0];
    const redirectTo = `${origin}/email-confirmation?email=${encodeURIComponent(email)}`;

    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'signup',
      email: email,
      options: {
        redirectTo,
      }
    });

    if (linkError) {
      console.error("Error generating confirmation link:", linkError);
      // Same answer as a success, so this can't be used to look up who has an account.
      return new Response(
        JSON.stringify({ message: "Confirmation email sent successfully" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Initialize Resend
    const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

    // Build an app link that includes token_hash so the frontend can verifyOtp()
    // and establish a session reliably (PKCE-friendly).
    const tokenHash = linkData.properties?.hashed_token;
    if (!tokenHash) {
      console.error('Missing hashed_token on generated link data');
      return new Response(
        JSON.stringify({ error: 'Failed to generate confirmation token' }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const confirmUrl = new URL(redirectTo);
    confirmUrl.searchParams.set('token_hash', tokenHash);
    confirmUrl.searchParams.set('type', 'signup');

    // Send confirmation email using Resend
    const emailResponse = await resend.emails.send({
      from: "ViralBot AI <onboarding@resend.dev>",
      to: [email],
      subject: "Confirm your email address",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Confirm your email address</h2>
          <p>Thank you for signing up! Please click the link below to confirm your email address and complete your registration.</p>
          <div style="margin: 30px 0;">
            <a href="${confirmUrl.toString()}" 
               style="background-color: #0066cc; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Confirm Email Address
            </a>
          </div>
          <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${confirmUrl.toString()}</p>
          <p style="color: #888; font-size: 14px; margin-top: 30px;">
            If you didn't create an account, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    if (emailResponse.error) {
      console.error("Error sending email:", emailResponse.error);
      return new Response(
        JSON.stringify({ error: "Failed to send confirmation email" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log("Confirmation email sent successfully:", emailResponse.data);

    return new Response(
      JSON.stringify({ message: "Confirmation email sent successfully" }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error("Error in resend-confirmation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);