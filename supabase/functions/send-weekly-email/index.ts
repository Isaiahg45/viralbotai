import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@4.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { requireServiceOrAdmin, statusOf } from "../_shared/auth.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[SEND-WEEKLY-EMAIL] ${step}${detailsStr}`);
};

const getWeeklyEmailHtml = (unsubscribeUrl: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rate ViralBot AI</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0a; color: #ffffff;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0a; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 20px 60px rgba(138, 43, 226, 0.2);">
          <!-- Header -->
          <tr>
            <td style="padding: 36px 40px 16px 40px; text-align: center;">
              <h1 style="margin: 0; font-size: 32px; font-weight: 800; letter-spacing: -0.02em; background: linear-gradient(135deg, #8B5CF6, #D946EF); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
                ⭐ How's ViralBot AI Working for You?
              </h1>
              <p style="margin: 10px 0 0 0; font-size: 14px; line-height: 1.6; color: #a0a0a0;">
                Your feedback shapes our product
              </p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 18px 40px 40px 40px;">
              <p style="margin: 0 0 18px 0; font-size: 18px; line-height: 1.6; color: #e0e0e0;">
                Hey there! 👋
              </p>

              <p style="margin: 0 0 18px 0; font-size: 16px; line-height: 1.75; color: #b0b0b0;">
                We're constantly improving ViralBot AI, and your experience matters most to us. Take 30 seconds to share your thoughts — it helps us build the features you actually need.
              </p>

              <!-- Rating Stars Visual -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 24px 0;">
                <tr>
                  <td align="center">
                    <p style="margin: 0 0 12px 0; font-size: 40px; letter-spacing: 8px;">
                      ⭐⭐⭐⭐⭐
                    </p>
                    <p style="margin: 0; font-size: 14px; color: #8B5CF6; font-weight: 600;">
                      Rate your experience (1-5 stars)
                    </p>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 18px 0 22px 0;">
                <tr>
                  <td style="padding: 18px; background: rgba(139, 92, 246, 0.10); border-radius: 12px; border: 1px solid rgba(139, 92, 246, 0.20);">
                    <p style="margin: 0 0 10px 0; font-size: 14px; color: #8B5CF6; font-weight: 700;">What we'd love to know:</p>
                    <ul style="margin: 0; padding-left: 20px; color: #d0d0d0; font-size: 14px; line-height: 2;">
                      <li>How easy was it to create your first video?</li>
                      <li>What features do you use the most?</li>
                      <li>What's missing that would make your life easier?</li>
                    </ul>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 6px 0 28px 0;">
                    <a href="https://viralbotai.app/profile" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #8B5CF6, #D946EF); color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 16px; box-shadow: 0 4px 20px rgba(139, 92, 246, 0.4);">
                      ⭐ Rate ViralBot AI →
                    </a>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 22px;">
                <tr>
                  <td style="padding: 18px; background: linear-gradient(135deg, rgba(217, 70, 239, 0.15), rgba(139, 92, 246, 0.15)); border-radius: 12px; text-align: center;">
                    <p style="margin: 0 0 6px 0; font-size: 14px; color: #D946EF; font-weight: 700;">🎁 Thank you for being part of our community!</p>
                    <p style="margin: 0; font-size: 14px; line-height: 1.8; color: #d0d0d0;">
                      Every rating helps us prioritize the right features.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin: 0; font-size: 16px; color: #d0d0d0;">
                Thanks for your support,<br>
                Isaiah<br>
                <span style="font-size: 14px; color: #888;">CEO and Founder of ViralBot AI</span>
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

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    await requireServiceOrAdmin(req);
    logStep("Function started - Weekly Rate Us email batch send");

    let requestBody: any = {};
    try {
      requestBody = await req.json();
    } catch {
      // allow empty bodies
    }

    const testEmailRaw =
      typeof requestBody?.test_email === "string"
        ? requestBody.test_email
        : typeof requestBody?.testEmail === "string"
          ? requestBody.testEmail
          : undefined;

    const testEmail = testEmailRaw ? String(testEmailRaw).trim().toLowerCase() : undefined;
    const limit = typeof requestBody?.limit === "number" ? Math.max(0, requestBody.limit) : undefined;

    if (testEmail) {
      logStep("Test mode enabled", { testEmail });

      const unsubscribeUrl = `https://viralbotai.app/unsubscribe?email=${encodeURIComponent(testEmail)}`;

      const { error } = await resend.emails.send({
        from: "ViralBot AI <updates@viralbotai.app>",
        to: [testEmail],
        subject: "⭐ Quick question: How's ViralBot AI working for you?",
        html: getWeeklyEmailHtml(unsubscribeUrl),
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });

      if (error) {
        throw new Error(`Resend test send failed: ${error.message ?? String(error)}`);
      }

      return new Response(JSON.stringify({ success: true, sent: 1, mode: "test" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1) Build an "unsubscribed" set (registered users)
    const { data: unsubProfiles, error: unsubProfilesError } = await supabaseClient
      .from("profiles")
      .select("id")
      .or("unsubscribed_at.not.is.null,marketing_emails_enabled.eq.false");

    if (unsubProfilesError) {
      throw new Error(`Failed to fetch unsubscribed profiles: ${unsubProfilesError.message}`);
    }

    const unsubscribedUserIds = new Set((unsubProfiles ?? []).map((p) => p.id));
    logStep("Unsubscribed registered users", { count: unsubscribedUserIds.size });

    // 2) Fetch ALL auth users (paginated) and include everyone except unsubscribed
    const registeredEmailsSet = new Set<string>();
    const unsubscribedEmailsSet = new Set<string>();

    let page = 1;
    const perPage = 1000;

    while (true) {
      const { data: authUsers, error: authError } = await supabaseClient.auth.admin.listUsers({
        page,
        perPage,
      });

      if (authError) {
        throw new Error(`Failed to fetch auth users: ${authError.message}`);
      }

      const users = authUsers?.users ?? [];
      logStep("Fetched auth users page", { page, count: users.length });

      if (users.length === 0) break;

      for (const user of users) {
        if (!user.email) continue;

        const email = user.email.toLowerCase();
        const isUnsubscribed = unsubscribedUserIds.has(user.id);

        if (isUnsubscribed) {
          unsubscribedEmailsSet.add(email);
          continue;
        }

        registeredEmailsSet.add(email);
      }

      page++;
    }

    const registeredEmails = Array.from(registeredEmailsSet);
    logStep("Registered user emails", { count: registeredEmails.length });

    // 3) Get newsletter subscribers from the blog (who are still active)
    const { data: newsletterSubs, error: newsletterError } = await supabaseClient
      .from("newsletter_subscriptions")
      .select("email")
      .eq("active", true);

    if (newsletterError) {
      logStep("Failed to fetch newsletter subscribers", { error: newsletterError.message });
    }

    const newsletterEmails = (newsletterSubs ?? [])
      .map((s) => s.email)
      .filter(Boolean)
      .map((e) => e.toLowerCase());

    logStep("Newsletter subscriber emails", { count: newsletterEmails.length });

    // 4) Exclude deleted accounts
    const { data: deletedAccounts, error: deletedError } = await supabaseClient
      .from("deleted_accounts")
      .select("email");

    if (deletedError) {
      logStep("Failed to fetch deleted accounts", { error: deletedError.message });
    }

    const deletedEmails = new Set(
      (deletedAccounts ?? [])
        .map((d) => d.email)
        .filter(Boolean)
        .map((e) => e.toLowerCase())
    );

    // 5) Combine + dedupe + remove unsubscribed + remove deleted
    const allEmailsSet = new Set([...registeredEmails, ...newsletterEmails]);

    for (const e of unsubscribedEmailsSet) allEmailsSet.delete(e);
    for (const e of deletedEmails) allEmailsSet.delete(e);

    let subscriberEmails = Array.from(allEmailsSet);

    if (typeof limit === "number" && limit > 0) {
      subscriberEmails = subscriberEmails.slice(0, limit);
      logStep("Limit applied", { limit, resulting: subscriberEmails.length });
    }

    logStep("Total unique emails to send", { count: subscriberEmails.length });

    if (subscriberEmails.length === 0) {
      logStep("No valid emails found");
      return new Response(JSON.stringify({ success: true, sent: 0 }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Resend Batch API supports up to 100 emails per request
    const batchSize = 100;
    let totalSent = 0;
    const errors: string[] = [];

    for (let i = 0; i < subscriberEmails.length; i += batchSize) {
      const recipients = subscriberEmails.slice(i, i + batchSize);
      const batchNumber = Math.floor(i / batchSize) + 1;

      logStep("Sending batch", { batchNumber, batchSize: recipients.length });

      const payload = recipients.map((email) => {
        const unsubscribeUrl = `https://viralbotai.app/unsubscribe?email=${encodeURIComponent(email)}`;

        return {
          from: "ViralBot AI <updates@viralbotai.app>",
          to: [email],
          subject: "⭐ Quick question: How's ViralBot AI working for you?",
          html: getWeeklyEmailHtml(unsubscribeUrl),
          headers: {
            "List-Unsubscribe": `<${unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        };
      });

      const { error } = await resend.batch.send(payload);

      if (error) {
        logStep("Batch send failed", { batchNumber, error: error.message ?? String(error) });
        errors.push(`batch_${batchNumber}: ${error.message ?? String(error)}`);
        continue;
      }

      totalSent += recipients.length;
    }

    logStep("Weekly Rate Us emails completed", { totalSent, errors: errors.length });

    return new Response(
      JSON.stringify({
        success: true,
        sent: totalSent,
        errors: errors.length > 0 ? errors : undefined,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    logStep("Error sending weekly emails", { error: error.message });
    return new Response(JSON.stringify({ error: error.message }), {
      status: statusOf(error, 500),
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
