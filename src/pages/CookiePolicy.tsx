import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const CookiePolicy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-8"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <article className="prose prose-lg dark:prose-invert max-w-none">
          <h1 className="text-4xl font-bold mb-4">Cookie Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 22, 2025</p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">What Are Cookies?</h2>
            <p>
              Cookies are small text files that are stored on your device (computer, tablet, or mobile) when you visit a website. They help websites remember your preferences, authenticate your identity, and improve your browsing experience.
            </p>
            <p className="mt-4">
              ViralBot AI uses cookies and similar technologies to provide, protect, and improve our service. This Cookie Policy explains how and why we use these technologies and your choices regarding their use.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Types of Cookies We Use</h2>
            
            <h3 className="text-xl font-semibold mb-3">1. Essential Cookies (Strictly Necessary)</h3>
            <p>
              These cookies are required for the basic functionality of our service and cannot be disabled:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Authentication cookies:</strong> Keep you logged in and secure your session</li>
              <li><strong>Security cookies:</strong> Protect against fraudulent activity and security threats</li>
              <li><strong>Session management:</strong> Remember your preferences during your visit</li>
              <li><strong>Load balancing:</strong> Distribute traffic efficiently across our servers</li>
            </ul>
            <p className="text-sm text-muted-foreground mb-4">
              Legal basis: These cookies are necessary for the performance of our contract with you (Terms of Service).
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-6">2. Functional Cookies</h3>
            <p>
              These cookies enhance functionality and personalization:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>User preferences:</strong> Remember your settings like theme (dark/light mode), language preferences</li>
              <li><strong>Video generation settings:</strong> Store your recent niche selections and preferences</li>
              <li><strong>Feature improvements:</strong> Enable enhanced features based on your usage patterns</li>
            </ul>
            <p className="text-sm text-muted-foreground mb-4">
              Legal basis: Your consent (you can withdraw consent at any time).
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-6">3. Analytics Cookies</h3>
            <p>
              These cookies help us understand how users interact with our service:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Usage statistics:</strong> Track which features are most popular</li>
              <li><strong>Performance monitoring:</strong> Identify and fix technical issues</li>
              <li><strong>Service improvement:</strong> Analyze trends to enhance user experience</li>
            </ul>
            <p className="text-sm text-muted-foreground mb-4">
              We use anonymized or pseudonymized data whenever possible. Legal basis: Legitimate interest in improving our service.
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-6">4. Payment & Billing Cookies</h3>
            <p>
              Stripe, our payment processor, uses cookies to:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Process payments securely</li>
              <li>Prevent fraud and unauthorized transactions</li>
              <li>Remember payment methods (if you choose to save them)</li>
            </ul>
            <p className="text-sm text-muted-foreground mb-4">
              Legal basis: Necessary for contract performance and legal compliance (payment processing regulations).
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Third-Party Cookies</h2>
            <p>
              We use the following third-party services that may set cookies on your device:
            </p>
            
            <h3 className="text-xl font-semibold mb-3 mt-4">Supabase (Database & Authentication)</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Purpose: User authentication, data storage, and session management</li>
              <li>Cookies: Authentication tokens, session identifiers</li>
              <li>Privacy Policy: <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://supabase.com/privacy</a></li>
            </ul>

            <h3 className="text-xl font-semibold mb-3 mt-4">Stripe (Payment Processing)</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Purpose: Secure payment processing and fraud prevention</li>
              <li>Cookies: Transaction security, fraud detection</li>
              <li>Privacy Policy: <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://stripe.com/privacy</a></li>
            </ul>

            <h3 className="text-xl font-semibold mb-3 mt-4">Cloudinary (Media Storage & Processing)</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Purpose: Video storage, processing, and delivery</li>
              <li>Privacy Policy: <a href="https://cloudinary.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://cloudinary.com/privacy</a></li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Local Storage & Session Storage</h2>
            <p>
              In addition to cookies, we use browser local storage and session storage to:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Maintain your login state across browser sessions</li>
              <li>Store draft video projects temporarily</li>
              <li>Cache frequently accessed data for faster loading</li>
              <li>Remember your consent preferences for this cookie policy</li>
            </ul>
            <p>
              Unlike cookies, local storage data does not expire automatically and remains until you clear your browser data or we delete it programmatically.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Cookie Duration</h2>
            <p>
              Cookies may be either "session" or "persistent" cookies:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Session cookies:</strong> Deleted when you close your browser</li>
              <li><strong>Persistent cookies:</strong> Remain on your device for a set period or until manually deleted</li>
            </ul>
            
            <div className="bg-muted/30 p-4 rounded-lg mt-4">
              <h4 className="font-semibold mb-2">Our Cookie Retention Periods:</h4>
              <ul className="text-sm space-y-1">
                <li>• Authentication cookies: Up to 7 days</li>
                <li>• Preference cookies: Up to 1 year</li>
                <li>• Analytics cookies: Up to 2 years</li>
                <li>• Security cookies: Session-only or up to 24 hours</li>
              </ul>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Your Cookie Choices</h2>
            
            <h3 className="text-xl font-semibold mb-3">Browser Settings</h3>
            <p>
              Most web browsers allow you to control cookies through their settings:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Block all cookies</li>
              <li>Block third-party cookies only</li>
              <li>Delete cookies after each browsing session</li>
              <li>Get notifications when websites try to set cookies</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3 mt-6">Browser-Specific Instructions</h3>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Chrome:</strong> Settings → Privacy and security → Cookies and other site data</li>
              <li><strong>Firefox:</strong> Settings → Privacy & Security → Cookies and Site Data</li>
              <li><strong>Safari:</strong> Preferences → Privacy → Cookies and website data</li>
              <li><strong>Edge:</strong> Settings → Cookies and site permissions → Cookies and site data</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3 mt-6">Impact of Disabling Cookies</h3>
            <p className="mb-4">
              <strong>Important:</strong> Disabling essential cookies will prevent you from using ViralBot AI's core features:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>You will not be able to log in or maintain your session</li>
              <li>Video generation and processing will not function</li>
              <li>Your preferences and settings will not be saved</li>
              <li>Payment processing will be unavailable</li>
            </ul>
            <p>
              Disabling non-essential cookies will not affect core functionality but may reduce personalization and service improvements.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Do Not Track (DNT)</h2>
            <p>
              Some browsers include a "Do Not Track" (DNT) feature. However, there is no universal standard for how websites should respond to DNT signals. Currently, ViralBot AI does not respond to DNT signals, but we respect your privacy choices through our consent banner and browser cookie settings.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">GDPR & CCPA Rights</h2>
            <p>
              If you are in the European Union or California, you have specific rights regarding cookies:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Right to withdraw consent:</strong> You can change your cookie preferences at any time</li>
              <li><strong>Right to object:</strong> You can object to certain types of cookies (e.g., analytics)</li>
              <li><strong>Right to access:</strong> Request information about the cookies we've set</li>
              <li><strong>Right to deletion:</strong> Request deletion of cookie data associated with your account</li>
            </ul>
            <p>
              To exercise these rights, contact us at viralbotaihelp@gmail.com or use the data management features in your account settings.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Updates to This Policy</h2>
            <p>
              We may update this Cookie Policy from time to time to reflect changes in our practices or for legal, operational, or regulatory reasons. When we make changes, we will update the "Last Updated" date at the top of this policy.
            </p>
            <p className="mt-4">
              If we make material changes, we will notify you by email (if you have an account) or through a prominent notice on our service before the changes take effect.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Contact Us</h2>
            <p>
              If you have questions about our use of cookies or this Cookie Policy, please contact us:
            </p>
            <p className="mt-2">
              Email: viralbotaihelp@gmail.com<br />
              Website: https://viralbotai.app<br />
              Subject Line: "Cookie Policy Inquiry"
            </p>
          </section>
        </article>
      </div>
    </div>
  );
};

export default CookiePolicy;
