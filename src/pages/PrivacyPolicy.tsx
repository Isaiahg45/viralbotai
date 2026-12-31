import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container mx-auto px-4 py-12 max-w-4xl flex-1">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-8"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <article className="prose prose-lg dark:prose-invert max-w-none">
          <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: February 10, 2026</p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">1. Introduction</h2>
            <p>
              ViralBot AI ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, share, and safeguard your information when you use our AI-powered video creation platform, including our website, applications, edge functions, and all related services (collectively, the "Service"). By using our Service, you consent to the practices described in this policy.
            </p>
            <p className="mt-4">
              <strong>Our Commitment:</strong> We implement industry-standard security measures including data encryption (AES-256), secure authentication protocols, and regular security audits to protect your personal information. All data transmissions are encrypted using TLS 1.3 protocol.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">2. Information We Collect</h2>

            <h3 className="text-xl font-semibold mb-3">2.1 Personal Information</h3>
            <p>We collect information you provide directly, including:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Email address and password (for account creation via email or username login)</li>
              <li>Display name, username, and avatar</li>
              <li>Profile preferences and onboarding data</li>
              <li>Payment and billing information (processed securely through Stripe — we never store full card details)</li>
              <li>Referral source information (how you heard about us)</li>
              <li>Feedback and ratings you submit</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">2.2 Usage Information</h3>
            <p>We automatically collect information about your usage, such as:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Video creation history, niche preferences, and platform selections</li>
              <li>Credit usage, daily credit claims, and subscription tier details</li>
              <li>Bulk upload session data and video trimming preferences</li>
              <li>Social media scheduler activity and connected account metadata</li>
              <li>Post analytics and engagement metrics from connected platforms</li>
              <li>Device information, IP address, browser type/version, and session data</li>
              <li>Login timestamps and frequency</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">2.3 Content You Create</h3>
            <p>
              We store videos, scripts, voiceovers, transcriptions, subtitles (SRT), and generated content you create to provide our Service. This includes original uploads, processed/trimmed videos, AI-generated descriptions, hashtags, and audio suggestions. All user-generated content is encrypted and stored securely in isolated storage buckets with row-level security (RLS) access controls.
            </p>
            <p className="mt-4">
              <strong>AI Training Disclaimer:</strong> We do not use your videos, scripts, or any content to train our AI models or share them with third parties for AI training purposes. Your content remains private unless you choose to share it publicly through connected social media accounts.
            </p>

            <h3 className="text-xl font-semibold mb-3">2.4 Third-Party Service Data</h3>
            <p>When you connect social media accounts (TikTok, Instagram, YouTube, etc.) for scheduled posting, we collect:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Platform account identifiers and display names</li>
              <li>OAuth access tokens and refresh tokens (stored encrypted)</li>
              <li>Profile picture URLs</li>
              <li>Post performance analytics (views, likes, comments, shares, saves, engagement rates)</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">2.5 Cookie and Tracking Data</h3>
            <p>
              We use cookies and similar tracking technologies for authentication, preferences, and analytics. For full details, see our <button onClick={() => navigate("/cookie-policy")} className="underline hover:text-primary">Cookie Policy</button>.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">3. How We Use Your Information</h2>
            <p>We use your information to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Provide, maintain, and improve our AI video creation services</li>
              <li>Process video uploads, transcriptions, subtitle burning, and trimming</li>
              <li>Generate AI-powered content suggestions, platform advice, and audio recommendations</li>
              <li>Manage your account, credits, and subscription billing</li>
              <li>Process daily credit claims and monthly credit refreshes</li>
              <li>Facilitate bulk video generation and batch processing</li>
              <li>Power the social media scheduler and post analytics dashboard</li>
              <li>Send transactional emails (welcome, payment confirmations, weekly updates)</li>
              <li>Send marketing emails (only with your consent; you can opt out anytime)</li>
              <li>Provide customer support and respond to feedback</li>
              <li>Analyze usage patterns to improve the user experience</li>
              <li>Detect and prevent fraud, abuse, or unauthorized access</li>
              <li>Enforce storage limits based on your subscription tier</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">4. Data Sharing and Disclosure</h2>
            <p>We do not sell your personal information. We may share it under these circumstances:</p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Supabase:</strong> Database hosting, authentication, file storage, and edge function execution</li>
              <li><strong>Stripe:</strong> Payment processing, subscription management, and billing portal (PCI DSS Level 1 compliant)</li>
              <li><strong>Cloudinary:</strong> Video processing, subtitle burning, and media transformation</li>
              <li><strong>OpenAI:</strong> AI-powered transcription, content generation, platform advice, and audio suggestions</li>
              <li><strong>Resend:</strong> Transactional and marketing email delivery</li>
              <li><strong>Social Media Platforms:</strong> When you use scheduled posting, we share your content with the platforms you connect (TikTok, Instagram, YouTube, etc.)</li>
              <li><strong>Legal Requirements:</strong> If required by law, court order, or valid legal process</li>
              <li><strong>Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets</li>
              <li><strong>Safety:</strong> To protect the rights, property, or safety of ViralBot AI, our users, or the public</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">5. Data Security & Encryption</h2>
            <p>
              We implement comprehensive technical and organizational measures to protect your personal information:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Data Encryption:</strong> All stored data is encrypted using AES-256 encryption at rest. Data in transit is protected using TLS 1.3 protocol.</li>
              <li><strong>Authentication Security:</strong> Secure password hashing, session management with automatic timeout, email confirmation flows, and password reset functionality.</li>
              <li><strong>Row-Level Security (RLS):</strong> Database-level access controls ensure users can only access their own data. All tables are protected with RLS policies.</li>
              <li><strong>Infrastructure Security:</strong> Our data is hosted on Supabase's secure infrastructure with SOC 2 Type II compliance, regular security audits, and DDoS protection.</li>
              <li><strong>Access Controls:</strong> Strict role-based access controls (RBAC) with admin and user roles. Principle of least privilege for data access.</li>
              <li><strong>Token Security:</strong> Social media OAuth tokens are stored encrypted with automatic expiration handling and secure refresh mechanisms.</li>
              <li><strong>Payment Security:</strong> All payment processing is handled by Stripe (PCI DSS Level 1 compliant). We never store complete payment card information.</li>
              <li><strong>Edge Function Security:</strong> All server-side operations run in isolated Deno edge functions with per-request authentication validation.</li>
              <li><strong>Regular Monitoring:</strong> Continuous security monitoring, automated threat detection, and incident response procedures.</li>
            </ul>
            <p className="mt-4">
              <strong>Important:</strong> While we use industry-leading security practices, no online transmission or storage method is 100% secure. We cannot guarantee absolute security but continuously work to improve our protections.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">6. Subscription Data & Payment Information</h2>
            <p>We process and store the following subscription-related data:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Subscription status (active/inactive), tier (Free, Pro, Lifetime Pro, Premium, Enterprise), and billing period</li>
              <li>Stripe customer ID and product/price identifiers</li>
              <li>Subscription start and end dates</li>
              <li>Credit balances and transaction history (credit additions, deductions, and descriptions)</li>
              <li>Daily credit claim timestamps</li>
            </ul>
            <p className="mt-4">
              Payment card details are processed and stored exclusively by Stripe. We only receive confirmation of successful transactions and basic billing metadata.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">7. Your Rights and Choices (GDPR & CCPA Compliance)</h2>
            <p className="mb-4">
              We are committed to compliance with GDPR (EU), CCPA (California), UK GDPR, and other applicable privacy regulations. You have the following rights:
            </p>
            
            <h3 className="text-xl font-semibold mb-3">Data Access & Portability</h3>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Right to Access:</strong> Request a copy of all personal data we hold about you</li>
              <li><strong>Data Export:</strong> Download your data in a machine-readable format (JSON/CSV)</li>
              <li><strong>Response Time:</strong> We will respond to access requests within 30 days (45 days for CCPA)</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Data Modification & Deletion</h3>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Right to Rectification:</strong> Update or correct your personal information at any time via your profile settings</li>
              <li><strong>Right to Erasure ("Right to be Forgotten"):</strong> Request complete deletion of your account and all associated data through the account deletion feature in your profile settings</li>
              <li><strong>Deletion Process:</strong> Account deletion is processed immediately. Your account record is moved to a deleted accounts log for fraud prevention, then permanently purged after 30 days. Certain data may be retained for legal compliance (e.g., transaction records for tax purposes)</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Data Processing Rights</h3>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Right to Object:</strong> Object to certain types of data processing (e.g., marketing, analytics)</li>
              <li><strong>Right to Restriction:</strong> Request limitation of how we process your data</li>
              <li><strong>Opt-out of Marketing:</strong> Unsubscribe from promotional and weekly emails at any time via the unsubscribe link in emails or through your privacy controls settings</li>
              <li><strong>Cookie Preferences:</strong> Manage cookie consent through our cookie consent banner</li>
              <li><strong>Do Not Sell (CCPA):</strong> We do not sell personal information. You may still exercise your right to opt out of any future sale.</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">How to Exercise Your Rights</h3>
            <p className="mb-2">
              <strong>Self-Service Options:</strong> Access your <button onClick={() => navigate("/profile")} className="underline hover:text-primary">profile settings</button> to update information, or <button onClick={() => navigate("/privacy-controls")} className="underline hover:text-primary">privacy controls</button> to manage email preferences and delete your account.
            </p>
            <p className="mb-4">
              <strong>Contact Support:</strong> Email viralbotaihelp@gmail.com with subject line "Privacy Rights Request" and specify which right you wish to exercise.
            </p>

            <h3 className="text-xl font-semibold mb-3">Verification Process</h3>
            <p>
              To protect your privacy, we will verify your identity before processing requests related to personal data. You may be asked to provide proof of account ownership via your registered email address.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">8. Data Retention</h2>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Active Accounts:</strong> Personal data is retained as long as your account is active</li>
              <li><strong>Video Content:</strong> Stored videos are retained according to your storage tier limits (Free: 5 videos, Pro: 50, Premium: 150, Enterprise: 150)</li>
              <li><strong>Deleted Accounts:</strong> Upon account deletion, personal data is removed within 30 days. A minimal deletion record (email, deletion date, reason) is retained for fraud prevention for up to 12 months</li>
              <li><strong>Transaction Records:</strong> Payment and credit history may be retained for up to 7 years for tax and legal compliance</li>
              <li><strong>Analytics Data:</strong> Aggregated, anonymized analytics data may be retained indefinitely for service improvement</li>
              <li><strong>Newsletter Subscriptions:</strong> Email subscription records are retained until you unsubscribe</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">9. Children's Privacy (COPPA Compliance)</h2>
            <p>
              Our services are not intended for users under 13 years of age. We do not knowingly collect personal information from children under 13. If you believe we have collected data from a child under 13, contact us immediately at viralbotaihelp@gmail.com and we will delete it promptly.
            </p>
            <p className="mt-4">
              <strong>Age Verification:</strong> By creating an account, you confirm that you are at least 13 years old (or 16 in the EU/EEA). Users under 18 should have parental consent before using paid features or connecting social media accounts.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">10. International Data Transfers</h2>
            <p>
              Your information may be processed in the United States or other countries where our service providers operate, which may have different data protection laws than your jurisdiction. We ensure appropriate safeguards are in place, including standard contractual clauses where applicable. By using our Service, you consent to such transfers.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">11. Automated Decision-Making</h2>
            <p>
              Our Service uses automated processing for the following purposes:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>AI Content Generation:</strong> Automated generation of video scripts, descriptions, hashtags, and subtitles</li>
              <li><strong>Platform Recommendations:</strong> AI-powered suggestions for optimal posting platforms based on your content niche</li>
              <li><strong>Audio Suggestions:</strong> Automated music and audio recommendations for your videos</li>
              <li><strong>Credit Management:</strong> Automated deduction of credits based on feature usage</li>
            </ul>
            <p className="mt-4">
              These automated processes do not make decisions that produce legal or similarly significant effects. You can always review and modify AI-generated content before publishing.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">12. Changes to This Privacy Policy</h2>
            <p>
              We may update this policy periodically. Material changes will be communicated via email to registered users or through a prominent notice on our Service. Changes are effective when posted with an updated "Last Updated" date. We encourage you to review this policy periodically.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">13. Contact Information</h2>
            <p>
              If you have any questions about this Privacy Policy or wish to exercise your privacy rights, please contact us at:
            </p>
            <p className="mt-2">
              <strong>Email:</strong> viralbotaihelp@gmail.com<br />
              <strong>Website:</strong> https://viralbotai.app<br />
              <strong>Response Time:</strong> We aim to respond to all privacy inquiries within 5 business days.
            </p>
          </section>
        </article>
      </div>
      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
