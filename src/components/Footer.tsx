import { useNavigate } from "react-router-dom";
import { Separator } from "@/components/ui/separator";
import { Mail, Shield, FileText, Cookie } from "lucide-react";

export const Footer = () => {
  const navigate = useNavigate();

  return (
    <footer className="bg-background border-t border-border mt-auto">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Company Info */}
          <div>
            <h3 className="font-bold text-lg mb-4 text-foreground">ViralBot AI</h3>
            <p className="text-sm text-muted-foreground mb-4">
              AI-powered video creation platform for generating viral short-form content.
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="w-4 h-4" />
              <a href="mailto:viralbotaihelp@gmail.com" className="hover:text-primary transition-colors">
                viralbotaihelp@gmail.com
              </a>
            </div>
          </div>

          {/* Product */}
          <div>
            <h4 className="font-semibold mb-4 text-foreground">Product</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button onClick={() => navigate("/pricing")} className="text-muted-foreground hover:text-primary transition-colors">
                  Pricing
                </button>
              </li>
              <li>
                <button onClick={() => navigate("/about")} className="text-muted-foreground hover:text-primary transition-colors">
                  About Us
                </button>
              </li>
              <li>
                <button onClick={() => navigate("/help")} className="text-muted-foreground hover:text-primary transition-colors">
                  Help Center
                </button>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold mb-4 text-foreground flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Legal
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button onClick={() => navigate("/privacy-policy")} className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                  <FileText className="w-3 h-3" />
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => navigate("/terms-of-service")} className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                  <FileText className="w-3 h-3" />
                  Terms of Service
                </button>
              </li>
              <li>
                <button onClick={() => navigate("/cookie-policy")} className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                  <Cookie className="w-3 h-3" />
                  Cookie Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-semibold mb-4 text-foreground">Resources</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button onClick={() => navigate("/blog")} className="text-muted-foreground hover:text-primary transition-colors">
                  Blog
                </button>
              </li>
              <li>
                <a 
                  href="https://viralbotai.app" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  Website
                </a>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="mb-8" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} ViralBot AI. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <p className="text-xs">
              This is an AI-powered service. Results may vary. See our{" "}
              <button onClick={() => navigate("/terms-of-service")} className="underline hover:text-primary">
                Terms
              </button>{" "}
              for limitations.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
