import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@4.0.0";
import { HttpError, isServiceCall, statusOf } from "../_shared/auth.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[SEND-PAYMENT-CONFIRMATION] ${step}${detailsStr}`);
};

// Plan names mapping - NEW PRICING
const PLAN_NAMES: Record<string, string> = {
  "prod_Tp5Q6TYVrB3mDp": "Pro",
  "prod_Tp5Qi26GlqeQOG": "Premium",
  "prod_Tp5QE3xtAxkWBk": "Enterprise",
  "prod_Tp5QBeVzioYUfC": "Pro",
  "prod_Tp5QtUDwGUxHVa": "Premium",
  "prod_Tp5QMtypQAUr80": "Enterprise",
};

const PLAN_CREDITS: Record<string, number> = {
  "prod_Tp5Q6TYVrB3mDp": 100,    // Pro - 100 credits
  "prod_Tp5Qi26GlqeQOG": 300,    // Premium - 300 credits
  "prod_Tp5QE3xtAxkWBk": 999999, // Enterprise - Unlimited
  "prod_Tp5QBeVzioYUfC": 100,    // Pro Annual - 100 credits
  "prod_Tp5QtUDwGUxHVa": 300,    // Premium Annual - 300 credits
  "prod_Tp5QMtypQAUr80": 999999, // Enterprise Annual - Unlimited
};

const getPaymentConfirmationHtml = (
  userName: string,
  planName: string,
  amount: string,
  credits: number,
  unsubscribeUrl: string
) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment Confirmed - ViralBot AI</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0a; color: #ffffff;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0a; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 20px 60px rgba(138, 43, 226, 0.2);">
          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 20px 40px; text-align: center;">
              <div style="font-size: 48px; margin-bottom: 16px;">✅</div>
              <h1 style="margin: 0; font-size: 28px; font-weight: 700; background: linear-gradient(135deg, #10B981, #34D399); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
                Payment Confirmed!
              </h1>
            </td>
          </tr>
          
          <!-- Main Content -->
          <tr>
            <td style="padding: 20px 40px 40px 40px;">
              <p style="margin: 0 0 20px 0; font-size: 18px; line-height: 1.6; color: #e0e0e0;">
                Hi ${userName || 'there'}! 👋
              </p>
              
              <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.7; color: #b0b0b0;">
                Your payment has been successfully processed. Thank you for upgrading to ViralBot AI ${planName}!
              </p>
              
              <!-- Payment Details Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 24px; background: rgba(16, 185, 129, 0.1); border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.2);">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-bottom: 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.1);">
                          <p style="margin: 0; font-size: 12px; color: #707070; text-transform: uppercase; letter-spacing: 1px;">Plan</p>
                          <p style="margin: 4px 0 0 0; font-size: 18px; font-weight: 600; color: #ffffff;">${planName}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 12px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.1);">
                          <p style="margin: 0; font-size: 12px; color: #707070; text-transform: uppercase; letter-spacing: 1px;">Amount Paid</p>
                          <p style="margin: 4px 0 0 0; font-size: 18px; font-weight: 600; color: #10B981;">${amount}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-top: 12px;">
                          <p style="margin: 0; font-size: 12px; color: #707070; text-transform: uppercase; letter-spacing: 1px;">Credits Added</p>
                          <p style="margin: 4px 0 0 0; font-size: 18px; font-weight: 600; color: #D946EF;">${credits === 999999 ? 'Unlimited' : credits.toLocaleString()}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              
              <!-- Benefits Section -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px; background: rgba(139, 92, 246, 0.1); border-radius: 12px;">
                    <p style="margin: 0 0 12px 0; font-size: 16px; color: #8B5CF6; font-weight: 600;">🎉 Your ${planName} Benefits</p>
                    <ul style="margin: 0; padding-left: 20px; color: #d0d0d0; font-size: 14px; line-height: 2;">
                      <li>${credits === 999999 ? 'Unlimited' : credits.toLocaleString()} monthly credits</li>
                      <li>Priority processing for all videos</li>
                      <li>Advanced analytics and insights</li>
                      <li>Premium customer support</li>
                    </ul>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.7; color: #b0b0b0;">
                Start using your new credits right away to create amazing viral content!
              </p>
              
              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 10px 0 30px 0;">
                    <a href="https://viralbotai.app/create-video" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #8B5CF6, #D946EF); color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 20px rgba(139, 92, 246, 0.4);">
                      Start Creating Now →
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0; font-size: 16px; color: #d0d0d0;">
                Thank you for choosing ViralBot AI!<br>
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
              <p style="margin: 0 0 10px 0; font-size: 12px; color: #707070;">
                This is a transactional email confirming your purchase.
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

interface PaymentConfirmationRequest {
  email: string;
  user_name?: string;
  product_id: string;
  amount: number;
  currency: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");
    if (!isServiceCall(req)) throw new HttpError(403, "Forbidden");

    const { email, user_name, product_id, amount, currency }: PaymentConfirmationRequest = await req.json();
    
    if (!email || !product_id) {
      throw new Error("Email and product_id are required");
    }

    const planName = PLAN_NAMES[product_id] || "Premium";
    const credits = PLAN_CREDITS[product_id] || 75;
    
    // Format amount (assuming amount is in cents)
    const formattedAmount = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency?.toUpperCase() || 'USD',
    }).format(amount / 100);
    
    logStep("Sending payment confirmation", { email, planName, amount: formattedAmount });

    const emailResponse = await resend.emails.send({
      from: "ViralBot AI <updates@viralbotai.app>",
      to: [email],
      subject: `✅ Payment Confirmed - Welcome to ViralBot AI ${planName}!`,
      html: getPaymentConfirmationHtml(
        user_name || '',
        planName,
        formattedAmount,
        credits,
        "{{{RESEND_UNSUBSCRIBE_URL}}}"
      ),
      headers: {
        "List-Unsubscribe": "{{{RESEND_UNSUBSCRIBE_URL}}}",
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    logStep("Payment confirmation email sent", { emailResponse });

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    logStep("Error sending payment confirmation", { error: error.message });
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: statusOf(error, 500),
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
