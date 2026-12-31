import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { LogOut, User, ChevronDown, Upload, Zap, Mic, Video, Tv, GraduationCap, Gamepad2, Scissors, Instagram, Youtube, MonitorPlay, Users, Link2 } from "lucide-react";
import { NotificationBell } from "@/components/NotificationBell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const solutionsForCreators = [
  { icon: Mic, label: "Podcasters", description: "Turn episodes into clips", niche: "podcasters" },
  { icon: Video, label: "YouTubers", description: "Create viral Shorts", niche: "youtubers" },
  { icon: Tv, label: "Streamers", description: "Stream highlights automatically", niche: "streamers" },
  { icon: GraduationCap, label: "Educators", description: "Educational content made easy", niche: "educators" },
  { icon: Gamepad2, label: "Gaming Creators", description: "Gaming clips that pop", niche: "gaming" },
];

const solutionsForCurators = [
  { icon: Scissors, label: "Clippers", description: "Scale your clipping business", niche: "clippers" },
  { icon: Instagram, label: "Instagram Theme Pages", description: "Build theme page empire", niche: "instagram-pages" },
  { icon: Youtube, label: "YouTube Shorts", description: "AI agent for Shorts channels", niche: "youtube-shorts" },
  { icon: MonitorPlay, label: "TikTok Pages", description: "Viral TikTok content", niche: "tiktok-pages" },
  { icon: Users, label: "Faceless Channels", description: "No face, all profit", niche: "faceless" },
];

export const Navigation = () => {
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();

  return (
    <nav className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-2">
      <div onClick={() => navigate(user ? "/dashboard" : "/")} className="cursor-pointer -ml-8 -mt-2">
        <Logo size="lg" className="h-28" />
      </div>
      
      <div className="flex items-center gap-6 ml-auto mr-8">
        {!user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                Solutions
                <ChevronDown className="w-3 h-3 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-[520px] bg-popover border border-border shadow-lg z-50 p-4">
              <div className="grid grid-cols-2 gap-x-6">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">For Creators</p>
                  {solutionsForCreators.map((item) => (
                    <DropdownMenuItem
                      key={item.niche}
                      onClick={() => navigate(`/solutions/${item.niche}`)}
                      className="flex items-start gap-3 p-2 cursor-pointer rounded-md"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mt-0.5 shrink-0">
                        <item.icon className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm text-foreground">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">For Curators</p>
                  {solutionsForCurators.map((item) => (
                    <DropdownMenuItem
                      key={item.niche}
                      onClick={() => navigate(`/solutions/${item.niche}`)}
                      className="flex items-start gap-3 p-2 cursor-pointer rounded-md"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mt-0.5 shrink-0">
                        <item.icon className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm text-foreground">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </div>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button variant="ghost" size="sm" onClick={() => navigate("/pricing")}>
          Pricing
        </Button>
        <Button variant="ghost" size="sm" onClick={() => navigate("/about")}>
          About
        </Button>
        <Button variant="ghost" size="sm" onClick={() => navigate("/help")}>
          Help Center
        </Button>
      </div>
      
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <NotificationBell />
            <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")}>
              Dashboard
            </Button>
            
            {/* Create Content Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline"
                  size="sm" 
                  data-tour="create-content-menu"
                >
                  Create Content
                  <ChevronDown className="w-3 h-3 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-popover border border-border shadow-lg z-50 p-1">
                <DropdownMenuItem onClick={() => navigate("/create-video")}>
                  <Upload className="w-4 h-4 mr-2" />
                  Create Single Video
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => navigate("/bulk-upload")}
                  className="relative overflow-hidden group my-1"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-purple-500/20 to-pink-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative flex items-center w-full">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-r from-primary via-purple-500 to-pink-500 flex items-center justify-center mr-2 shadow-lg shadow-primary/40">
                      <Zap className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="font-medium bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent">
                      Bulk Upload
                    </span>
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-400 to-orange-500 text-white font-semibold">
                      PRO
                    </span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => navigate("/connect-social")}
                  className="relative overflow-hidden group my-1"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-cyan-500/20 to-sky-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative flex items-center w-full">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-500 via-cyan-500 to-sky-500 flex items-center justify-center mr-2 shadow-lg shadow-blue-500/40">
                      <Link2 className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="font-medium bg-gradient-to-r from-blue-400 via-cyan-400 to-sky-400 bg-clip-text text-transparent">
                      Connect Social Media
                    </span>
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-400 to-orange-500 text-white font-semibold">
                      PRO
                    </span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" data-tour="profile-menu">
                  <User className="w-4 h-4 mr-2" />
                  Profile
                  <ChevronDown className="w-3 h-3 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-popover border border-border shadow-lg z-50">
                <DropdownMenuItem onClick={() => navigate("/profile")}>
                  <User className="w-4 h-4 mr-2" />
                  My Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={async () => {
                  await signOut();
                  navigate('/');
                }} className="text-destructive focus:text-destructive">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/auth?tab=signin")}
            >
              Log In
            </Button>
            <Button
              variant="hero"
              size="sm"
              onClick={() => navigate("/auth?tab=signup")}
            >
              Sign Up
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
};
