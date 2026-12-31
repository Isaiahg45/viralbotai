import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminProtectedRoute } from "@/components/AdminProtectedRoute";
import Index from "./pages/Index";
import SpringBreakBanner from "@/components/SpringBreakBanner";
import AdminCreditAdjustment from "./pages/AdminCreditAdjustment";
import NotFound from "./pages/NotFound";
import CreateVideo from "./pages/CreateVideo";
import VideoResult from "./pages/VideoResult";
import Dashboard from "./pages/Dashboard";
import ClipDetail from "./pages/ClipDetail";
import BulkUpload from "./pages/BulkUpload";
import FinanceTips from "./pages/FinanceTips";
import LifeHacks from "./pages/LifeHacks";
import PsychologyFacts from "./pages/PsychologyFacts";
import GamingNews from "./pages/GamingNews";
import StudyTips from "./pages/StudyTips";
import Motivation from "./pages/Motivation";
import Pricing from "./pages/Pricing";
import About from "./pages/About";
import Blog from "./pages/Blog";
import Auth from "./pages/Auth";
import EmailConfirmation from "./pages/EmailConfirmation";
import Help from "./pages/Help";
import Profile from "./pages/Profile";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import CookiePolicy from "./pages/CookiePolicy";
import ResetPassword from "./pages/ResetPassword";
import PrivacyControls from "./pages/PrivacyControls";
import Unsubscribe from "./pages/Unsubscribe";
import SocialScheduler from "./pages/SocialScheduler";
import ConnectSocialMedia from "./pages/ConnectSocialMedia";
import Solutions from "./pages/Solutions";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <BrowserRouter>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <SpringBreakBanner />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/create-video" element={
              <ProtectedRoute>
                <CreateVideo />
              </ProtectedRoute>
            } />
            <Route path="/video-result" element={
              <ProtectedRoute>
                <VideoResult />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/clip/:id" element={
              <ProtectedRoute>
                <ClipDetail />
              </ProtectedRoute>
            } />
            <Route path="/bulk-upload" element={
              <ProtectedRoute>
                <BulkUpload />
              </ProtectedRoute>
            } />
            <Route path="/finance-tips" element={<FinanceTips />} />
            <Route path="/life-hacks" element={<LifeHacks />} />
            <Route path="/psychology-facts" element={<PsychologyFacts />} />
            <Route path="/gaming-news" element={<GamingNews />} />
            <Route path="/study-tips" element={<StudyTips />} />
            <Route path="/motivation" element={<Motivation />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/about" element={<About />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/email-confirmation" element={<EmailConfirmation />} />
            <Route path="/help" element={<Help />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            <Route path="/scheduler" element={
              <ProtectedRoute>
                <SocialScheduler />
              </ProtectedRoute>
            } />
            <Route path="/connect-social" element={
              <ProtectedRoute>
                <ConnectSocialMedia />
              </ProtectedRoute>
            } />
            <Route path="/privacy-controls" element={
              <ProtectedRoute>
                <PrivacyControls />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            <Route path="/admin/credits" element={
              <AdminProtectedRoute>
                <AdminCreditAdjustment />
              </AdminProtectedRoute>
            } />
            <Route path="/solutions/:niche" element={<Solutions />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </BrowserRouter>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
