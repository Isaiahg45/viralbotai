import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Brain, Play, DollarSign, Download } from "lucide-react";
import { TrimDemoBox } from "@/components/TrimDemoBox";

const workflowSteps = [
  {
    step: 1,
    icon: Brain,
    title: "Generation",
    description: "Our AI analyzes viral patterns to generate trendy hashtags and relatable captions optimized for your niche, helping you to gain more views.",
    color: "text-purple-400",
    gradient: "from-purple-500/20 to-pink-500/20"
  },
  {
    step: 2,
    icon: Play,
    title: "Customize your Clips",
    description: "Customize clips to your liking with our settings while using the AI-video generation tool.",
    color: "text-blue-400",
    gradient: "from-blue-500/20 to-cyan-500/20"
  },
  {
    step: 3,
    icon: DollarSign,
    title: "Free to Start",
    description: "Our mission is to democratize automated content creation, so our software allows you to generate AI clips for completely free to start.",
    color: "text-green-400",
    gradient: "from-green-500/20 to-emerald-500/20"
  },
  {
    step: 4,
    icon: Download,
    title: "Export & Post",
    description: "Download your ready-to-post AI-clip with captions and any other special feature you add to the clip to make it tailored just for you.",
    color: "text-orange-400",
    gradient: "from-orange-500/20 to-red-500/20"
  }
];

export const WorkflowSection = () => {
  return (
    <section className="py-20 px-4 relative">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            From Idea to <span className="bg-gradient-primary bg-clip-text text-transparent">Viral Video</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-3xl mx-auto">
            Viral Bot transforms your ideas into automated, engaging social media clips in just minutes. 
            No video editing experience required.
          </p>
        </div>

        <TrimDemoBox />

        <div className="grid lg:grid-cols-2 xl:grid-cols-4 gap-8">
          {workflowSteps.map((step, index) => {
            const IconComponent = step.icon;
            return (
              <div key={step.step} className="relative">
                <Card className={`p-6 bg-gradient-to-br ${step.gradient} backdrop-blur-sm border-primary/10 hover:border-primary/30 transition-all duration-300 h-full`}>
                  <div className="flex items-center justify-end mb-4">
                    <div className={`p-3 rounded-lg bg-primary/10 ${step.color}`}>
                      <IconComponent className="w-6 h-6" />
                    </div>
                  </div>
                  
                  <h3 className="font-bold text-xl mb-3">{step.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </Card>

              </div>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <p className="text-muted-foreground mb-4">
            Average creation time: <span className="text-primary font-semibold">1-3 minutes</span>
          </p>
        </div>
      </div>
    </section>
  );
};