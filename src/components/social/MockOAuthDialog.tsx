import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

interface MockOAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  platform: "tiktok" | "instagram" | "youtube";
  onConnect: (username: string) => Promise<void>;
}

const PLATFORM_CONFIG = {
  tiktok: { name: "TikTok", placeholder: "your_tiktok_handle", label: "Username" },
  instagram: { name: "Instagram", placeholder: "your_instagram_handle", label: "Username" },
  youtube: { name: "YouTube", placeholder: "your_channel_handle", label: "Channel Handle" },
};

export const MockOAuthDialog = ({ open, onOpenChange, platform, onConnect }: MockOAuthDialogProps) => {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);

  const config = PLATFORM_CONFIG[platform];

  const handleConnect = async () => {
    if (!username.trim()) return;
    setLoading(true);
    try {
      await onConnect(username.trim());
      setUsername("");
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect {config.name}</DialogTitle>
          <DialogDescription>
            Enter your {config.name} {platform === 'youtube' ? 'channel handle' : 'username'} to connect your account. Your stats will be fetched automatically.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="username">{config.name} {config.label}</Label>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">@</span>
              <Input
                id="username"
                placeholder={config.placeholder}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleConnect()}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            ViralBot AI will automatically pull your public profile stats ({platform === 'youtube' ? 'subscribers, videos' : 'followers, following, likes'}) from {config.name}.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConnect} disabled={!username.trim() || loading}>
            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Connect Account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
