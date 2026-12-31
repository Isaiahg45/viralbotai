import { useState } from "react";
import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";

const SpringBreakBanner = () => {
  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem("easter-banner-dismissed") === "true";
  });

  const handleDismiss = () => {
    localStorage.setItem("easter-banner-dismissed", "true");
    setDismissed(true);
  };
  const navigate = useNavigate();

  // Show banner from April 5, 2026 through April 21, 2026 (Easter Monday)
  const now = new Date();
  const start = new Date("2026-04-05T00:00:00");
  const end = new Date("2026-04-22T00:00:00");

  if (dismissed || now < start || now >= end) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[60] bg-gradient-to-r from-purple-500 via-pink-500 to-green-500 text-white py-2.5 px-4 text-center text-sm font-semibold shadow-lg">
      <div className="max-w-4xl mx-auto flex items-center justify-center gap-3">
        <span>🐣 Easter Break Deal — Lifetime Pro <span className="line-through opacity-75">$89.99</span> <span className="text-lg font-bold">$39.99</span> Limited Time!</span>
        <button
          onClick={() => navigate("/pricing")}
          className="bg-white/20 hover:bg-white/30 px-3 py-0.5 rounded-full text-xs font-bold transition-colors"
        >
          Grab It →
        </button>
        <button
          onClick={handleDismiss}
          className="ml-2 hover:bg-white/20 rounded-full p-0.5 transition-colors"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default SpringBreakBanner;
