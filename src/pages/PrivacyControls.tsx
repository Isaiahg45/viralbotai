import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Shield, Eye, Cookie } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

const PrivacyControls = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    analyticsTracking: true,
    personalizedContent: true,
  });

  const handleLocalToggle = (key: 'analyticsTracking' | 'personalizedContent') => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
    toast({
      title: "Settings Updated",
      description: "Your privacy preferences have been saved.",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Link to="/profile" className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Profile
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Privacy Controls</h1>
          <p className="text-muted-foreground">
            Manage how your data is collected and used.
          </p>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Data Usage
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="analytics">Analytics Tracking</Label>
                  <p className="text-sm text-muted-foreground">
                    Allow us to collect anonymous usage data to improve our service
                  </p>
                </div>
                <Switch
                  id="analytics"
                  checked={settings.analyticsTracking}
                  onCheckedChange={() => handleLocalToggle('analyticsTracking')}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="personalized">Personalized Content</Label>
                  <p className="text-sm text-muted-foreground">
                    Get content recommendations based on your activity
                  </p>
                </div>
                <Switch
                  id="personalized"
                  checked={settings.personalizedContent}
                  onCheckedChange={() => handleLocalToggle('personalizedContent')}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cookie className="w-5 h-5" />
                Cookie Preferences
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Manage your cookie preferences for this website.
              </p>
              <Button variant="outline" asChild>
                <Link to="/cookie-policy">View Cookie Policy</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Your Rights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                You have the right to access, correct, or delete your personal data. 
                For any data requests, please contact us.
              </p>
              <Button variant="outline" asChild>
                <a href="mailto:viralbotaihelp@gmail.com">Contact Support</a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PrivacyControls;
