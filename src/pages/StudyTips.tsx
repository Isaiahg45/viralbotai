import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, BookOpen, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";

const StudyTips = () => {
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
              <BookOpen className="w-6 h-6 text-purple-400" />
            </div>
            <h1 className="text-3xl font-bold">Study Tips Content</h1>
          </div>
        </div>

        <div className="grid gap-6">
          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">Create Viral Study Content</h2>
            <p className="text-muted-foreground mb-6">
              Generate effective study tips and educational content that helps students succeed.
            </p>
            
            <div className="grid md:grid-cols-2 gap-4">
              <Button size="lg" className="h-20 flex-col">
                <GraduationCap className="w-6 h-6 mb-2" />
                Study Methods
              </Button>
              <Button size="lg" variant="outline" className="h-20 flex-col">
                <BookOpen className="w-6 h-6 mb-2" />
                Learning Strategies
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StudyTips;