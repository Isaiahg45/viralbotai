import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Zap, Lightbulb } from "lucide-react";
import { Link } from "react-router-dom";

const LifeHacks = () => {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link to="/">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-primary/10">
              <Zap className="w-6 h-6 text-yellow-400" />
            </div>
            <h1 className="text-3xl font-bold">Life Hacks Content</h1>
          </div>
        </div>

        <div className="grid gap-6">
          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">Create Viral Life Hack Content</h2>
            <p className="text-muted-foreground mb-6">
              Generate clever life hacks that make everyday tasks easier and more efficient.
            </p>
            
            <div className="grid md:grid-cols-2 gap-4">
              <Button size="lg" className="h-20 flex-col">
                <Lightbulb className="w-6 h-6 mb-2" />
                Productivity Hacks
              </Button>
              <Button size="lg" variant="outline" className="h-20 flex-col">
                <Zap className="w-6 h-6 mb-2" />
                Quick Fixes
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LifeHacks;