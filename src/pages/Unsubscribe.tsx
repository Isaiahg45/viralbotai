import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, Mail, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const Unsubscribe = () => {
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email");
  const [status, setStatus] = useState<"confirm" | "loading" | "success" | "error">("confirm");
  const [errorMessage, setErrorMessage] = useState("");

  const handleUnsubscribe = async () => {
    if (!email) return;
    
    setStatus("loading");
    
    try {
      const response = await fetch(
        `https://zmpfoirywurigvnyoink.supabase.co/functions/v1/unsubscribe?email=${encodeURIComponent(email)}`,
        { method: "GET" }
      );
      
      if (response.ok) {
        setStatus("success");
      } else {
        setStatus("error");
        setErrorMessage("Failed to unsubscribe. Please try again.");
      }
    } catch (err) {
      setStatus("error");
      setErrorMessage("An error occurred. Please try again.");
    }
  };

  if (!email) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center p-10">
          <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-4">Invalid Request</h1>
          <p className="text-muted-foreground">No email address provided.</p>
        </div>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center p-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Processing your request...</p>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center p-10 max-w-md">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-4">You've Been Unsubscribed</h1>
          <p className="text-muted-foreground mb-6">
            You will no longer receive marketing emails from ViralBot AI.
          </p>
          <Button asChild>
            <a href="https://viralbotai.app">Return to ViralBot AI</a>
          </Button>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center p-10 max-w-md">
          <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-4">Something Went Wrong</h1>
          <p className="text-muted-foreground mb-6">{errorMessage}</p>
          <Button onClick={() => setStatus("confirm")}>Try Again</Button>
        </div>
      </div>
    );
  }

  // Confirmation screen
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center p-10 max-w-md">
        <Mail className="h-12 w-12 text-primary mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-foreground mb-4">Unsubscribe from Updates?</h1>
        <p className="text-muted-foreground mb-2">
          Are you sure you want to unsubscribe?
        </p>
        <p className="text-sm text-muted-foreground mb-6">
          {email}
        </p>
        <div className="flex gap-4 justify-center">
          <Button variant="outline" asChild>
            <a href="https://viralbotai.app">No, Keep Me Subscribed</a>
          </Button>
          <Button variant="destructive" onClick={handleUnsubscribe}>
            Yes, Unsubscribe
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Unsubscribe;
