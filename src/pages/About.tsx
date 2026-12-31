import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Zap, Users, Target, Award } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { useNavigate } from "react-router-dom";

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-4xl lg:text-6xl font-bold mb-6">
              About <span className="bg-gradient-hero bg-clip-text text-transparent">ViralBot AI</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              We're revolutionizing content creation by making viral clip automation accessible to all content creators through the power of AI.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-center mb-20">
            <div>
              <h2 className="text-3xl font-bold mb-6">Our Mission</h2>
              <p className="text-lg text-muted-foreground mb-6">
                Viral bot AI is a tool for faceless content creators to automate the process of posting content and to help their videos go viral. We believe every content creator should have access to tools that simplify creating viral-worthy content without the complexity of using multiple apps and technical expertise.
              </p>
              <p className="text-lg text-muted-foreground mb-8">
                Our AI-powered platform transforms raw footage into polished, optimized videos with hashtags and scheduled posting and many other settings.
              </p>
              <Button variant="glow" onClick={() => navigate("/create-video")}>
                Start Creating
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="text-center">
                  <Zap className="w-8 h-8 text-primary mx-auto mb-2" />
                  <CardTitle className="text-2xl">AI-Powered</CardTitle>
                  <CardDescription>Smart optimization</CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="text-center">
                  <Users className="w-8 h-8 text-primary mx-auto mb-2" />
                  <CardTitle className="text-2xl">Easy</CardTitle>
                  <CardDescription>One-click creation</CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="text-center">
                  <Target className="w-8 h-8 text-primary mx-auto mb-2" />
                  <CardTitle className="text-2xl">Optimized</CardTitle>
                  <CardDescription>For virality</CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="text-center">
                  <Award className="w-8 h-8 text-primary mx-auto mb-2" />
                  <CardTitle className="text-2xl">Quality</CardTitle>
                  <CardDescription>Professional results</CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>

          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-8">Why Choose ViralBot AI?</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>AI-Powered Automation</CardTitle>
                  <CardDescription>
                    Our advanced AI simplifies the process of creating clips with special features, such as scheduled posting, hashtag generation, and caption generation
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>One-Click Creation</CardTitle>
                  <CardDescription>
                    Upload your raw footage, and let our AI handle clip editing, captions, hashtags, and posting automatically.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Quality Results</CardTitle>
                  <CardDescription>
                    Our AI technology edits your raw clip and adds trending features designed to maximize engagement and reach your target audience quickly.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>

          <div className="text-center py-16 bg-muted/30 rounded-2xl">
            <h2 className="text-3xl font-bold mb-4">Ready to Go Viral?</h2>
            <p className="text-lg text-muted-foreground mb-8">
              Start creating engaging content with our AI-powered software.
            </p>
            <Button variant="glow" size="lg" onClick={() => navigate("/create-video")}>
              Start Creating Today
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default About;
