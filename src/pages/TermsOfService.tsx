import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";

const TermsOfService = () => {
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
          <h1 className="text-4xl font-bold mb-4">Terms of Service</h1>
          <p className="text-muted-foreground mb-8">Last updated: February 10, 2026</p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
            <p>
              By accessing or using ViralBot AI (the "Service"), you agree to be bound by these Terms of Service ("Terms"). If you disagree with any part, you may not access the Service. Your continued use of the Service constitutes acceptance of any updates to these Terms.
            </p>
            <p className="mt-4">
              <strong>Age Requirement:</strong> You must be at least 13 years old (or 16 in the EU/EEA) to use this Service. Users under 18 should obtain parental consent before using paid features or connecting social media accounts.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">2. Description of Service</h2>
            <p>
              ViralBot AI is an AI-powered platform for creating short-form video content. Our Service includes:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>AI-powered video processing, transcription, and subtitle generation</li>
              <li>Video trimming, aspect ratio adjustment, and bulk video generation</li>
              <li>AI-generated descriptions, hashtags, and platform-specific recommendations</li>
              <li>Audio suggestions and soundtrack recommendations</li>
              <li>Social media scheduling and cross-platform posting</li>
              <li>Post analytics and performance tracking for connected accounts</li>
              <li>Script generation and voiceover capabilities</li>
              <li>Credit-based and subscription-based access tiers</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">3. User Accounts</h2>
            <h3 className="text-xl font-semibold mb-3">3.1 Registration</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>You may register using an email address or username</li>
              <li>You must provide accurate and complete registration information</li>
              <li>You are responsible for maintaining the confidentiality of your account credentials</li>
              <li>You are responsible for all activity that occurs under your account</li>
              <li>You must notify us immediately of any unauthorized use of your account</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">3.2 Account Deletion</h3>
            <p>
              You may delete your account at any time through your profile settings. Upon deletion, your personal data will be removed in accordance with our <button onClick={() => navigate("/privacy-policy")} className="underline hover:text-primary">Privacy Policy</button>. Account deletion is irreversible and any remaining credits or active subscriptions will be forfeited.
            </p>

            <h3 className="text-xl font-semibold mb-3">3.3 Account Suspension & Termination</h3>
            <p>
              We reserve the right to suspend or terminate accounts for violations of these Terms, abusive behavior, fraudulent activity, illegal content creation, or excessive system abuse. We will make reasonable efforts to notify you before termination except in cases of severe violations.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">4. Pricing, Credits & Subscriptions</h2>

            <h3 className="text-xl font-semibold mb-3">4.1 Free Tier</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>New users receive 15 credits upon signup</li>
              <li>5 free credits can be claimed daily</li>
              <li>Free tier includes basic video generation with ViralBot AI watermark on captions</li>
              <li>Video storage limited to 5 videos</li>
              <li>Certain features (e.g., Transcribe & Analyze) are restricted to paid tiers</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">4.2 Paid Subscriptions</h3>
            <p className="mb-2">We offer the following paid subscription tiers (prices subject to change with notice):</p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Pro:</strong> $9.99/month or $95.50/year — 100 credits/month, 50 video storage, no watermark, scheduled posting, bulk upload (3–15 videos), Transcribe & Analyze</li>
              <li><strong>Lifetime Pro:</strong> $89.99 one-time payment — Permanent Pro features, 100 credits refreshed monthly</li>
              <li><strong>Enterprise:</strong> $49.99/month — Unlimited credits, 150 video storage, API access, team collaboration, custom integrations</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">4.3 Credit System</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Credits are consumed when using video creation and processing features</li>
              <li>The Transcribe & Analyze feature costs 5 credits per use</li>
              <li>Monthly subscription credits refresh at the start of each billing cycle</li>
              <li>Unused monthly credits do not roll over to the next billing period</li>
              <li>Daily free credits (5 per day) are available to all users regardless of subscription tier</li>
              <li>Credit balances and history are viewable in your dashboard</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">4.4 Billing & Payment</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>All payments are processed securely through Stripe</li>
              <li>Subscription fees are billed on a recurring basis (monthly or annually)</li>
              <li>You can manage your subscription, update payment methods, or cancel through the Stripe Customer Portal</li>
              <li>Price changes will be communicated at least 30 days in advance</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">4.5 Refund Policy</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Payments are generally non-refundable</li>
              <li>Refunds may be issued if the Service was not delivered or not delivered as described</li>
              <li>Lifetime Pro purchases are non-refundable after 14 days from purchase</li>
              <li>Refund requests should be directed to viralbotaihelp@gmail.com</li>
              <li>Canceling a subscription stops future charges but does not trigger a refund for the current billing period</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">5. Video Storage Limits</h2>
            <p>Storage limits are enforced by subscription tier:</p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Free:</strong> 5 videos</li>
              <li><strong>Pro / Lifetime Pro:</strong> 50 videos</li>
              <li><strong>Enterprise:</strong> 150 videos</li>
            </ul>
            <p>
              When you reach your storage limit, you must delete existing videos or upgrade your plan before creating new content. We reserve the right to remove stored videos for accounts that remain inactive for more than 12 months.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">6. User Content</h2>

            <h3 className="text-xl font-semibold mb-3">6.1 Ownership</h3>
            <p>
              You retain ownership of all content you create using the Service, including videos, scripts, voiceovers, and any derivative works. AI-generated elements (descriptions, hashtags, subtitles) become part of your content upon generation.
            </p>

            <h3 className="text-xl font-semibold mb-3">6.2 License to Us</h3>
            <p>
              By using the Service, you grant ViralBot AI a worldwide, non-exclusive, royalty-free license to use, store, process, and transmit your content solely to provide and improve the Service. This license terminates when you delete your content or account, except for content that has already been shared publicly.
            </p>

            <h3 className="text-xl font-semibold mb-3">6.3 Watermark</h3>
            <p>
              Free tier users' content may include a "ViralBot AI" watermark on captions. Paid subscribers (Pro and above) have the watermark removed. You may not remove, obscure, or alter the watermark on free tier content.
            </p>

            <h3 className="text-xl font-semibold mb-3">6.4 Content Restrictions</h3>
            <p>You may not create, upload, or distribute content that:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Violates any applicable local, state, national, or international law or regulation</li>
              <li>Infringes any patent, trademark, trade secret, copyright, or other intellectual property right</li>
              <li>Contains hate speech, harassment, threats, or discriminatory content</li>
              <li>Promotes violence, terrorism, illegal activity, or self-harm</li>
              <li>Is pornographic, sexually explicit, or exploitative</li>
              <li>Contains malware, viruses, or harmful code</li>
              <li>Impersonates any person or entity, or misrepresents your affiliation</li>
              <li>Violates the privacy or publicity rights of any third party</li>
              <li>Contains personal information of minors without parental consent</li>
              <li>Is deceptive, misleading, or constitutes fraud</li>
            </ul>
            <p>
              We reserve the right to remove any content that violates these restrictions without notice and to terminate accounts of repeat offenders.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">7. Social Media Scheduling & Connected Accounts</h2>
            <ul className="list-disc pl-6 mb-4">
              <li>You may connect third-party social media accounts (TikTok, Instagram, YouTube, etc.) to schedule and publish content</li>
              <li>By connecting accounts, you authorize ViralBot AI to post content on your behalf at your specified times</li>
              <li>You are solely responsible for all content posted through connected accounts and for compliance with each platform's terms of service</li>
              <li>We are not liable for any content removal, account suspension, or penalties imposed by third-party platforms</li>
              <li>You may disconnect any social media account at any time through your connected accounts settings</li>
              <li>Post analytics data is collected from connected platforms and displayed in your analytics dashboard</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">8. AI-Generated Content & Important Limitations</h2>
            <p className="mb-4">
              <strong>Critical Disclaimer:</strong> ViralBot AI uses artificial intelligence to generate and process video content. AI technology has inherent limitations and variability:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>No Guarantee of Virality:</strong> We do not guarantee that content will "go viral," achieve specific view counts, or generate engagement. The name "ViralBot" reflects our aspiration, not a promise of results.</li>
              <li><strong>Output Variability:</strong> AI-generated content quality varies based on input quality, specifications, and algorithmic processing. Results are not deterministic and may differ between generations.</li>
              <li><strong>Transcription Accuracy:</strong> AI transcriptions and subtitles may contain errors, especially with accents, technical terminology, or background noise. Always review before publishing.</li>
              <li><strong>Content Accuracy:</strong> AI may produce content with factual inaccuracies, biases, or inappropriate material. You are responsible for reviewing all content before publication.</li>
              <li><strong>Platform Recommendations:</strong> AI platform advice and hashtag suggestions are based on general patterns and may not be optimal for your specific audience or niche.</li>
              <li><strong>"As-Is" Service:</strong> AI-generated content is provided "as-is" without warranties of any kind, express or implied.</li>
              <li><strong>No Professional Advice:</strong> AI-generated content should not be considered professional advice (legal, financial, medical, etc.).</li>
            </ul>
            <p>
              By using our AI services, you acknowledge and accept these limitations. You are solely responsible for any content you publish or distribute using our Service.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">9. Prohibited Uses</h2>
            <p>You agree not to use the Service to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Violate any applicable laws or regulations</li>
              <li>Create spam, unsolicited content, or engage in mass distribution</li>
              <li>Impersonate any person or entity</li>
              <li>Attempt to gain unauthorized access to the Service, other accounts, or our systems</li>
              <li>Reverse engineer, decompile, or disassemble any part of the Service</li>
              <li>Use automated scripts or bots to interact with the Service (except via authorized API access on Enterprise tier)</li>
              <li>Resell, redistribute, or sublicense access to the Service without authorization</li>
              <li>Circumvent usage limits, storage limits, or credit restrictions</li>
              <li>Use the Service to compete with ViralBot AI or create a competing product</li>
              <li>Introduce viruses, malware, or other harmful technology</li>
              <li>Interfere with the Service's operation, infrastructure, or other users' experience</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">10. Intellectual Property</h2>
            <p>
              The Service, including its design, features, branding, logos, UI/UX, code, algorithms, and documentation, are owned by ViralBot AI and protected by copyright, trademark, and other intellectual property laws. You may not copy, modify, distribute, or create derivative works based on our Service without express written permission.
            </p>
            <p className="mt-4">
              The ViralBot AI name, logo, and all related names, logos, product and service names are trademarks of ViralBot AI. You may not use them without our prior written consent.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">11. Third-Party Services</h2>
            <p>
              The Service integrates with third-party services including but not limited to Stripe (payments), Supabase (infrastructure), Cloudinary (media processing), OpenAI (AI capabilities), and various social media platforms. Your use of these third-party services is subject to their respective terms and privacy policies. We are not responsible for the availability, accuracy, or practices of third-party services.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">12. Disclaimers and Limitation of Liability</h2>
            <p className="mb-4">
              THE SERVICE IS PROVIDED "AS-IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
            </p>
            <p className="mb-4">
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, VIRALBOT AI SHALL NOT BE LIABLE FOR:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Any indirect, incidental, special, consequential, or punitive damages</li>
              <li>Loss of data, profits, revenue, or business opportunities</li>
              <li>Service interruptions, downtime, or data loss</li>
              <li>Errors or inaccuracies in AI-generated content</li>
              <li>Actions taken by third-party platforms on content posted via our scheduling features</li>
              <li>Unauthorized access to your account due to your failure to secure credentials</li>
              <li>Any damages exceeding the total amount you paid to us in the 12 months preceding the claim</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">13. Indemnification</h2>
            <p>
              You agree to indemnify, defend, and hold harmless ViralBot AI, its officers, directors, employees, and agents from and against any and all claims, damages, losses, liabilities, costs, and expenses (including reasonable attorneys' fees) arising from: (a) your use of the Service, (b) content you create, upload, or distribute, (c) your violation of these Terms, (d) your violation of any third-party rights, or (e) content posted through connected social media accounts.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">14. Dispute Resolution</h2>
            <p>
              Any disputes arising from these Terms or your use of the Service shall first be addressed through informal negotiation by contacting viralbotaihelp@gmail.com. If the dispute cannot be resolved within 30 days, either party may pursue binding arbitration or file a claim in the appropriate jurisdiction. You agree to waive any right to participate in a class action lawsuit against ViralBot AI.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">15. Changes to Terms</h2>
            <p>
              We may modify these Terms at any time. Material changes will be communicated via email to registered users or through a prominent notice on the Service at least 14 days before they take effect. Your continued use of the Service after changes become effective constitutes acceptance of the revised Terms. If you do not agree to the updated Terms, you must stop using the Service.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">16. Termination</h2>
            <p>
              You may terminate your account at any time through your profile settings. We may terminate or suspend your access immediately, without prior notice, for conduct that we determine violates these Terms or is harmful to other users or the Service. Upon termination:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Your right to use the Service ceases immediately</li>
              <li>Any remaining credits are forfeited and non-refundable</li>
              <li>Active subscriptions will not be refunded for the current billing period</li>
              <li>Your content will be deleted in accordance with our Privacy Policy</li>
              <li>Provisions that by their nature should survive termination (including limitations of liability, indemnification, and dispute resolution) will remain in effect</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">17. Governing Law</h2>
            <p>
              These Terms are governed by and construed in accordance with the laws of the United States, without regard to conflict of law principles. Any legal proceedings arising from these Terms shall be brought exclusively in the courts of the jurisdiction where ViralBot AI operates.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">18. Severability</h2>
            <p>
              If any provision of these Terms is found to be unenforceable or invalid, that provision shall be limited or eliminated to the minimum extent necessary so that the remaining provisions remain in full force and effect.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">19. Entire Agreement</h2>
            <p>
              These Terms, together with our <button onClick={() => navigate("/privacy-policy")} className="underline hover:text-primary">Privacy Policy</button> and <button onClick={() => navigate("/cookie-policy")} className="underline hover:text-primary">Cookie Policy</button>, constitute the entire agreement between you and ViralBot AI regarding the Service and supersede any prior agreements.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">20. Contact Information</h2>
            <p>
              If you have any questions about these Terms of Service, please contact us at:
            </p>
            <p className="mt-2">
              <strong>Email:</strong> viralbotaihelp@gmail.com<br />
              <strong>Website:</strong> https://viralbotai.app<br />
              <strong>Response Time:</strong> We aim to respond to all inquiries within 5 business days.
            </p>
          </section>
        </article>
      </div>
      <Footer />
    </div>
  );
};

export default TermsOfService;
