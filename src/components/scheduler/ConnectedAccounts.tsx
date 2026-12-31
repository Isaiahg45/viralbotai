import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Youtube, Instagram, Linkedin, Plus, Trash2, RefreshCw, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface SocialAccount {
  id: string;
  platform: string;
  account_name: string;
  account_id: string;
  profile_picture_url: string | null;
  is_connected: boolean;
  created_at: string;
}

const PLATFORMS = [
  { id: "youtube", name: "YouTube", icon: Youtube, color: "bg-red-500", available: true },
  { id: "instagram", name: "Instagram", icon: Instagram, color: "bg-gradient-to-br from-purple-500 to-pink-500", available: true },
  { id: "tiktok", name: "TikTok", icon: null, color: "bg-black", available: true },
  { id: "linkedin", name: "LinkedIn", icon: Linkedin, color: "bg-blue-600", available: false },
];

export const ConnectedAccounts = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchAccounts();
    }
  }, [user]);

  const fetchAccounts = async () => {
    try {
      const { data, error } = await supabase
        .from("social_accounts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAccounts(data || []);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      toast.error("Failed to load connected accounts");
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (platformId: string) => {
    setConnecting(platformId);
    
    // For now, show a message that OAuth integration is coming
    // In a real implementation, this would redirect to the platform's OAuth flow
    toast.info(`${platformId.charAt(0).toUpperCase() + platformId.slice(1)} integration coming soon! OAuth setup required.`);
    
    setConnecting(null);
  };

  const handleDisconnect = async (accountId: string) => {
    try {
      const { error } = await supabase
        .from("social_accounts")
        .delete()
        .eq("id", accountId);

      if (error) throw error;
      
      setAccounts(accounts.filter(a => a.id !== accountId));
      toast.success("Account disconnected");
    } catch (error) {
      console.error("Error disconnecting account:", error);
      toast.error("Failed to disconnect account");
    }
  };

  const getPlatformIcon = (platformId: string) => {
    const platform = PLATFORMS.find(p => p.id === platformId);
    if (!platform) return null;
    
    if (platformId === "tiktok") {
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
        </svg>
      );
    }
    
    const Icon = platform.icon;
    return Icon ? <Icon className="w-5 h-5" /> : null;
  };

  const getConnectedAccount = (platformId: string) => {
    return accounts.find(a => a.platform === platformId);
  };

  return (
    <div className="space-y-6">
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Connect your social media accounts to start scheduling posts. OAuth integration with each platform is required for full functionality.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLATFORMS.map((platform) => {
          const connectedAccount = getConnectedAccount(platform.id);
          
          return (
            <Card key={platform.id} className={`relative ${!platform.available ? 'opacity-60' : ''}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-lg ${platform.color} text-white`}>
                    {getPlatformIcon(platform.id)}
                  </div>
                  {!platform.available && (
                    <Badge variant="secondary" className="text-xs">Coming Soon</Badge>
                  )}
                  {connectedAccount?.is_connected && (
                    <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                      Connected
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg mt-3">{platform.name}</CardTitle>
              </CardHeader>
              <CardContent>
                {connectedAccount ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={connectedAccount.profile_picture_url || undefined} />
                        <AvatarFallback>
                          {connectedAccount.account_name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {connectedAccount.account_name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          @{connectedAccount.account_id}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleConnect(platform.id)}
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Refresh
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDisconnect(connectedAccount.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    className="w-full"
                    disabled={!platform.available || connecting === platform.id}
                    onClick={() => handleConnect(platform.id)}
                  >
                    {connecting === platform.id ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4 mr-2" />
                    )}
                    Connect
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
