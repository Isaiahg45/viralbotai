import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Navigation } from "@/components/Navigation";
import { Shield, Loader2, Plus, Minus, RefreshCw } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const AdminCreditAdjustment = () => {
  const [email, setEmail] = useState("");
  const [credits, setCredits] = useState("");
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleCreditOperation = async (mode: 'add' | 'set' | 'deduct') => {
    if (!email || !credits) {
      toast({
        title: "Missing Information",
        description: "Please enter both email and credit amount",
        variant: "destructive",
      });
      return;
    }

    const amount = parseInt(credits);
    if (isNaN(amount) || amount < 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid positive number",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      let description = reason || `Admin ${mode} credits`;
      let finalAmount = amount;
      let finalMode = mode;

      // For deduct, we use 'add' mode with negative amount
      if (mode === 'deduct') {
        finalAmount = -amount;
        finalMode = 'add';
        description = reason || 'Admin deducted credits';
      }

      const { data, error } = await supabase.functions.invoke('add-credits-admin', {
        body: {
          email,
          amount: mode === 'set' ? amount : finalAmount,
          mode: mode === 'set' ? 'set' : 'add',
          description
        }
      });

      if (error) throw error;

      const actionWord = mode === 'add' ? 'Added' : mode === 'deduct' ? 'Deducted' : 'Set';
      toast({
        title: "Success!",
        description: `${actionWord} ${amount} credits for ${email}`,
      });
      
      // Reset form
      setCredits("");
      setReason("");
    } catch (error: any) {
      console.error('Error adjusting credits:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to adjust credits",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <Navigation />
      <div className="max-w-2xl mx-auto px-6 pt-32 pb-16">
        <Card className="p-8">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Credit Adjustment Tool</h1>
              <p className="text-muted-foreground text-sm">Admin-only credit management</p>
            </div>
          </div>
          
          <div className="space-y-6">
            <div>
              <Label htmlFor="email">User Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="mt-1"
              />
            </div>

            <Tabs defaultValue="add" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="add" className="flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Add
                </TabsTrigger>
                <TabsTrigger value="deduct" className="flex items-center gap-2">
                  <Minus className="w-4 h-4" />
                  Deduct
                </TabsTrigger>
                <TabsTrigger value="set" className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4" />
                  Set Exact
                </TabsTrigger>
              </TabsList>

              <TabsContent value="add" className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="credits-add">Credits to Add</Label>
                  <Input
                    id="credits-add"
                    type="number"
                    min="0"
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    placeholder="100"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="reason-add">Reason (optional)</Label>
                  <Textarea
                    id="reason-add"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Bonus credits for..."
                    className="mt-1"
                  />
                </div>
                <Button 
                  onClick={() => handleCreditOperation('add')} 
                  disabled={isLoading}
                  className="w-full bg-green-600 hover:bg-green-700"
                  size="lg"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Add Credits
                </Button>
              </TabsContent>

              <TabsContent value="deduct" className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="credits-deduct">Credits to Deduct</Label>
                  <Input
                    id="credits-deduct"
                    type="number"
                    min="0"
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    placeholder="100"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="reason-deduct">Reason (required for audit)</Label>
                  <Textarea
                    id="reason-deduct"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Correction: duplicate subscription credits..."
                    className="mt-1"
                  />
                </div>
                <Button 
                  onClick={() => handleCreditOperation('deduct')} 
                  disabled={isLoading}
                  className="w-full bg-red-600 hover:bg-red-700"
                  size="lg"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Minus className="w-4 h-4 mr-2" />
                  )}
                  Deduct Credits
                </Button>
              </TabsContent>

              <TabsContent value="set" className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="credits-set">Set Credits To</Label>
                  <Input
                    id="credits-set"
                    type="number"
                    min="0"
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    placeholder="200"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="reason-set">Reason (required for audit)</Label>
                  <Textarea
                    id="reason-set"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Setting correct balance after..."
                    className="mt-1"
                  />
                </div>
                <Button 
                  onClick={() => handleCreditOperation('set')} 
                  disabled={isLoading}
                  className="w-full bg-amber-600 hover:bg-amber-700"
                  size="lg"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Set Exact Credits
                </Button>
              </TabsContent>
            </Tabs>

            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-xs text-destructive">
                <strong>Warning:</strong> All credit adjustments are logged and audited. Use responsibly.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminCreditAdjustment;