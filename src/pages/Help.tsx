import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Navigation } from "@/components/Navigation";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Mail, MessageCircle, HelpCircle } from "lucide-react";

const Help = () => {
  const contactEmail = "viralbotaihelp@gmail.com";

  const handleEmailContact = () => {
    window.location.href = `mailto:${contactEmail}`;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <HelpCircle className="w-16 h-16 mx-auto text-primary mb-4" />
            <h1 className="text-4xl lg:text-5xl font-bold mb-4">
              Help Center
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Need assistance? We're here to help you create amazing viral videos with AI.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <Card className="p-8 text-center">
              <Mail className="w-12 h-12 mx-auto text-primary mb-4" />
              <h3 className="text-xl font-semibold mb-2">Email Support</h3>
              <p className="text-muted-foreground mb-6">
                Get in touch with our support team for any questions or issues.
              </p>
              <div className="mb-4">
                <a 
                  href={`mailto:${contactEmail}`}
                  className="text-primary hover:underline font-medium"
                >
                  {contactEmail}
                </a>
              </div>
              <Button onClick={handleEmailContact} className="w-full">
                <Mail className="w-4 h-4 mr-2" />
                Send Email
              </Button>
            </Card>

            <Card className="p-8">
              <div className="text-center mb-6">
                <MessageCircle className="w-12 h-12 mx-auto text-primary mb-4" />
                <h3 className="text-xl font-semibold mb-2">FAQ</h3>
                <p className="text-muted-foreground">
                  Common questions and quick solutions to get you started.
                </p>
              </div>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="item-1">
                  <AccordionTrigger>How do I create my first video?</AccordionTrigger>
                  <AccordionContent>
                    Click "Create Video" and select your niche to get started. Follow the prompts to customize your video settings and generate your first AI-powered viral clip.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-3">
                  <AccordionTrigger>How long does it take?</AccordionTrigger>
                  <AccordionContent>
                    Most videos are generated in 1-3 minutes depending on the length and complexity of your chosen settings.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-5">
                  <AccordionTrigger>What file formats and sizes do you support?</AccordionTrigger>
                  <AccordionContent>
                    ViralBot AI supports MP4, MOV, and WebM video formats with a maximum file size of 1 GB. For best results, we recommend uploading videos in MP4 format.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-6">
                  <AccordionTrigger>What platforms do ViralBot optimize content for?</AccordionTrigger>
                  <AccordionContent>
                    ViralBot AI optimizes your content for TikTok, Instagram Reels, and YouTube Shorts. Our AI automatically generates platform-specific hashtags, captions, and aspect ratios to maximize engagement on each platform.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Help;