import { HttpError, statusOf } from "../_shared/auth.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@4.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[SEND-WELCOME-EMAIL] ${step}${detailsStr}`);
};

const getWelcomeEmailHtml = (unsubscribeUrl: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to ViralBot AI</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0a; color: #ffffff;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0a; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 20px 60px rgba(138, 43, 226, 0.2);">
          <!-- Header -->
          <tr>
            <td style="padding: 0 40px 20px 40px; text-align: center;">
              <h1 style="margin: 0; font-size: 32px; font-weight: 700; background: linear-gradient(135deg, #8B5CF6, #D946EF); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
                🚀 Welcome to ViralBot AI!
              </h1>
            </td>
          </tr>
          
          <!-- Main Content -->
          <tr>
            <td style="padding: 20px 40px 40px 40px;">
              <p style="margin: 0 0 20px 0; font-size: 18px; line-height: 1.6; color: #e0e0e0;">
                We're thrilled to have you on board!
              </p>
              
              <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.7; color: #b0b0b0;">
                ViralBot AI helps you automate content creation and maximize your chances of going viral without wasting hours on repetitive tasks.
              </p>
              
              <!-- Features -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 16px; background: rgba(139, 92, 246, 0.1); border-radius: 12px; border-left: 4px solid #8B5CF6;">
                    <p style="margin: 0 0 8px 0; font-size: 14px; color: #8B5CF6; font-weight: 600;">✨ What you can do:</p>
                    <ul style="margin: 0; padding-left: 20px; color: #d0d0d0; font-size: 14px; line-height: 1.8;">
                      <li>Transform clips into viral-ready short-form videos</li>
                      <li>Automatically generate captions, hashtags, and subtitles</li>
                      <li>Optimize posting times with trending audio</li>
                    </ul>
                  </td>
                </tr>
              </table>
              
              <!-- Credits Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px; background: linear-gradient(135deg, rgba(217, 70, 239, 0.15), rgba(139, 92, 246, 0.15)); border-radius: 12px; text-align: center;">
                    <p style="margin: 0 0 8px 0; font-size: 14px; color: #D946EF; font-weight: 600;">🎁 Welcome Bonus!</p>
                    <p style="margin: 0; font-size: 36px; font-weight: 700; color: #ffffff;">15</p>
                    <p style="margin: 8px 0 0 0; font-size: 12px; color: #a0a0a0;">You get 15 free credits your first month, then 5/month</p>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.7; color: #b0b0b0;">
                Experiment with different clips and niches to see how much time you save while growing your audience.
              </p>
              
              <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.7; color: #b0b0b0;">
                As an early user, your feedback is invaluable — we'd love to hear it.
              </p>
              
              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 10px 0 30px 0;">
                    <a href="https://viralbotai.app/dashboard" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #8B5CF6, #D946EF); color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 20px rgba(139, 92, 246, 0.4);">
                      Start Creating →
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0; font-size: 16px; line-height: 1.7; color: #b0b0b0;">
                Let's make your content work for you.
              </p>
              
              <p style="margin: 20px 0 0 0; font-size: 16px; color: #d0d0d0;">
                — The ViralBot AI Team
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="padding: 20px 40px; background: rgba(0, 0, 0, 0.3); text-align: center; border-top: 1px solid rgba(255, 255, 255, 0.1);">
              <p style="margin: 0 0 10px 0; font-size: 12px; color: #707070;">
                © ${new Date().getFullYear()} ViralBot AI. All rights reserved.
              </p>
              <p style="margin: 0; font-size: 12px; color: #707070;">
                <a href="${unsubscribeUrl}" style="color: #8B5CF6; text-decoration: none;">Unsubscribe</a> from marketing emails
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const { email, user_id } = await req.json();
    
    if (!email) {
      throw new Error("Email is required");
    }
    
    // Sent before the person has confirmed their email, so there is no session
    // yet. The database lets each new address through exactly once.
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } },
    );
    const { data: allowed, error: claimError } = await supabaseAdmin.rpc("claim_welcome_email", {
      p_email: String(email),
    });
    if (claimError) throw new Error(claimError.message);
    if (!allowed) throw new HttpError(403, "Forbidden");

    logStep("Sending welcome email", { user_id });

    // Build unsubscribe URL pointing to the app page
    const unsubscribeUrl = `https://viralbotai.app/unsubscribe?email=${encodeURIComponent(email)}`;
    
    // Send welcome email with direct unsubscribe link
    const emailResponse = await resend.emails.send({
      from: "ViralBot AI <updates@viralbotai.app>",
      to: [email],
      subject: "🚀 Welcome to ViralBot AI - Let's Go Viral!",
      html: getWelcomeEmailHtml(unsubscribeUrl),
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    logStep("Email sent successfully", { emailResponse });

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    logStep("Error sending welcome email", { error: error.message });
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: statusOf(error, 500),
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
