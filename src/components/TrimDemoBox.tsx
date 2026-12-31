import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Upload, Video, Sparkles, Check } from "lucide-react";

export const TrimDemoBox = () => {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [description, setDescription] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [selectedNiche, setSelectedNiche] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const demoAnimation = async () => {
      // Reset all states
      setUploadProgress(0);
      setUploadComplete(false);
      setDescription("");
      setTargetAudience("");
      setSelectedNiche("");
      setStartTime("");
      setEndTime("");
      setCurrentStep(0);

      // Wait before starting
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Step 1: File upload animation
      setCurrentStep(1);
      for (let i = 0; i <= 100; i += 10) {
        setUploadProgress(i);
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      setUploadComplete(true);
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Step 2: Type description
      setCurrentStep(2);
      const descText = "Amazing sports highlights from today's game!";
      for (let i = 0; i <= descText.length; i++) {
        setDescription(descText.slice(0, i));
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      await new Promise(resolve => setTimeout(resolve, 600));
      
      // Step 3: Type target audience
      setCurrentStep(3);
      const audienceText = "Sports enthusiasts, ages 18-35";
      for (let i = 0; i <= audienceText.length; i++) {
        setTargetAudience(audienceText.slice(0, i));
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      await new Promise(resolve => setTimeout(resolve, 600));
      
      // Step 4: Select niche
      setCurrentStep(4);
      setSelectedNiche("Sports");
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Step 5: Type trim times
      setCurrentStep(5);
      const startTimeText = "0:15";
      for (let i = 0; i <= startTimeText.length; i++) {
        setStartTime(startTimeText.slice(0, i));
        await new Promise(resolve => setTimeout(resolve, 150));
      }
      
      await new Promise(resolve => setTimeout(resolve, 400));
      
      const endTimeText = "0:45";
      for (let i = 0; i <= endTimeText.length; i++) {
        setEndTime(endTimeText.slice(0, i));
        await new Promise(resolve => setTimeout(resolve, 150));
      }
      
      // Wait before restarting
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Restart animation
      demoAnimation();
    };

    demoAnimation();
  }, []);

  return (
    <div className="max-w-4xl mx-auto mb-16">
      <Card className="p-8 bg-gradient-to-br from-primary/5 to-primary-glow/5 border-primary/20 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-primary/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-primary-glow/10 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 rounded-lg bg-primary/10">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Live Demo: Create Your Viral Clip</h3>
            <Badge variant="secondary" className="ml-auto">Interactive Preview</Badge>
          </div>
          
          <div className="space-y-6">
            {/* Upload Section */}
            <div className={`space-y-2 transition-all duration-300 ${currentStep >= 1 ? 'opacity-100' : 'opacity-50'}`}>
              <Label className="text-sm font-medium">Upload Video</Label>
              <div className={`border-2 border-dashed rounded-lg p-8 transition-all duration-300 ${
                uploadComplete 
                  ? 'border-primary bg-primary/5' 
                  : uploadProgress > 0 
                    ? 'border-primary bg-primary/10' 
                    : 'border-muted-foreground/30 bg-muted/50'
              }`}>
                {!uploadComplete ? (
                  <div className="text-center space-y-3">
                    <Upload className={`w-8 h-8 mx-auto transition-all duration-300 ${
                      uploadProgress > 0 ? 'text-primary animate-pulse' : 'text-muted-foreground'
                    }`} />
                    {uploadProgress > 0 ? (
                      <>
                        <p className="text-sm font-medium">Uploading video.mp4...</p>
                        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                          <div 
                            className="bg-primary h-full transition-all duration-300 rounded-full"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">{uploadProgress}%</p>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">Drop your video here or click to upload</p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Video className="w-6 h-6 text-primary" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">video.mp4</p>
                      <p className="text-xs text-muted-foreground">15.2 MB • 1:30 duration</p>
                    </div>
                    <Check className="w-5 h-5 text-primary" />
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div className={`space-y-2 transition-all duration-300 ${currentStep >= 2 ? 'opacity-100' : 'opacity-50'}`}>
              <Label htmlFor="demo-description" className="text-sm font-medium">
                Video Description
              </Label>
              <Textarea
                id="demo-description"
                value={description}
                placeholder="Describe your video content..."
                readOnly
                className={`resize-none ${currentStep === 2 && description ? 'ring-2 ring-primary' : ''}`}
                rows={2}
              />
            </div>

            {/* Target Audience */}
            <div className={`space-y-2 transition-all duration-300 ${currentStep >= 3 ? 'opacity-100' : 'opacity-50'}`}>
              <Label htmlFor="demo-audience" className="text-sm font-medium">
                Target Audience
              </Label>
              <Input
                id="demo-audience"
                value={targetAudience}
                placeholder="Who is your target audience?"
                readOnly
                className={currentStep === 3 && targetAudience ? 'ring-2 ring-primary' : ''}
              />
            </div>

            {/* Niche Selection */}
            <div className={`space-y-2 transition-all duration-300 ${currentStep >= 4 ? 'opacity-100' : 'opacity-50'}`}>
              <Label className="text-sm font-medium">Content Niche</Label>
              <div className="flex flex-wrap gap-2">
                {['Sports', 'Gaming', 'Education', 'Entertainment'].map((niche) => (
                  <Badge 
                    key={niche}
                    variant={selectedNiche === niche ? 'default' : 'outline'}
                    className={`cursor-default transition-all duration-300 ${
                      selectedNiche === niche ? 'ring-2 ring-primary scale-105' : ''
                    }`}
                  >
                    {niche}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Trim Controls */}
            <div className={`space-y-2 transition-all duration-300 ${currentStep >= 5 ? 'opacity-100' : 'opacity-50'}`}>
              <Label className="text-sm font-medium">Trim Video (Optional)</Label>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="demo-start" className="text-xs text-muted-foreground">
                    Start Time
                  </Label>
                  <Input
                    id="demo-start"
                    value={startTime}
                    placeholder="0:00"
                    readOnly
                    className={`font-mono ${currentStep === 5 && startTime ? 'ring-2 ring-primary' : ''}`}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="demo-end" className="text-xs text-muted-foreground">
                    End Time
                  </Label>
                  <Input
                    id="demo-end"
                    value={endTime}
                    placeholder="0:00"
                    readOnly
                    className={`font-mono ${currentStep === 5 && endTime ? 'ring-2 ring-primary' : ''}`}
                  />
                </div>
              </div>
            </div>
          </div>
          
          <p className="text-sm text-muted-foreground mt-6 text-center">
            Watch how easy it is to create viral-ready content in minutes
          </p>
        </div>
      </Card>
    </div>
  );
};
