import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface ProcessingRequest {
  videoPath: string;
  renderedVideoPath?: string;
  fileName: string;
  niche: string;
  platform: string;
  aspectRatio: string;
  targetAudience: string;
  videoDescription: string;
  transcriptionText?: string;
  includeSubtitles?: boolean;
  trimStart?: string;
  trimEnd?: string;
  userId: string;
  audioData?: string;
  subscriptionTier?: string;
  editorEdits?: Record<string, unknown>;
}

// Generate simple subtitles based on video duration and description
function generateSimpleSubtitles(description: string, durationSeconds: number): Array<{start: number; end: number; text: string}> {
  const words = description.split(/\s+/).filter(w => w.length > 0);
  if (words.length === 0) return [];
  
  const subtitles: Array<{start: number; end: number; text: string}> = [];
  const wordsPerSubtitle = 4;
  const totalChunks = Math.ceil(words.length / wordsPerSubtitle);
  const timePerChunk = Math.min(2.5, durationSeconds / totalChunks);
  
  let currentTime = 0;
  for (let i = 0; i < words.length && currentTime < durationSeconds; i += wordsPerSubtitle) {
    const chunk = words.slice(i, i + wordsPerSubtitle).join(' ');
    subtitles.push({
      start: currentTime,
      end: Math.min(currentTime + timePerChunk, durationSeconds),
      text: chunk
    });
    currentTime += timePerChunk;
  }
  
  return subtitles;
}

// Generate SRT from subtitles
function generateSRTFromSubtitles(subtitles: Array<{ start: number; end: number; text: string }>): string {
  if (!subtitles || subtitles.length === 0) return '';

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const millis = Math.floor((seconds % 1) * 1000);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
  };
  
  return subtitles.map((subtitle, index) => 
    `${index + 1}\n${formatTime(subtitle.start)} --> ${formatTime(subtitle.end)}\n${subtitle.text}\n`
  ).join('\n');
}

async function analyzeVideoWithAI(
  niche: string, 
  platform: string, 
  targetAudience: string, 
  videoDescription: string, 
  transcriptionText: string | undefined,
  subscriptionTier: string = 'free'
): Promise<{
  title: string;
  description: string;
  hashtags: string[];
}> {
  console.log('Starting AI analysis...');
  console.log('Transcription provided:', transcriptionText ? `Yes (${transcriptionText.length} chars)` : 'No');
  
  // Determine hashtag count based on subscription tier
  const getHashtagCount = () => {
    switch (subscriptionTier) {
      case 'free': return '5-10';
      case 'pro': return '20-30';
      case 'premium':
      case 'enterprise': return '30-40';
      default: return '5-10';
    }
  };
  const hashtagCount = getHashtagCount();
  const hashtagQuality = subscriptionTier === 'free' 
    ? 'Mix broad reach tags with specific niche tags'
    : 'Generate HIGHLY SPECIFIC, MICRO-NICHE hashtags targeting exact topic, audience, and interests.';

  // Build content context - prioritize transcription if available
  let contentContext = '';
  if (transcriptionText && transcriptionText.trim().length > 0) {
    contentContext = `
TRANSCRIPTION (WHAT IS SAID IN THE VIDEO - USE THIS AS PRIMARY CONTEXT):
"${transcriptionText}"

Additional context from user: ${videoDescription || 'None provided'}`;
  } else {
    contentContext = `Video Description: ${videoDescription || 'Engaging video content'}`;
  }

  const systemPrompt = `You are an expert at creating viral ${platform} content. Generate engaging titles, descriptions, and hashtags.

${transcriptionText ? `IMPORTANT: The user has provided a TRANSCRIPTION of the actual audio/speech in the video. You MUST use this transcription as the PRIMARY source to understand what the video is about. Base your title, description, and hashtags on what is ACTUALLY SAID in the video.` : ''}

Consider:
- Platform: ${platform}
- Niches: ${niche}
- Target audience: ${targetAudience}
- Subscription tier: ${subscriptionTier.toUpperCase()}

Generate hashtags that:
1. Cover ALL niches: "${niche}"
2. Relate to THE ACTUAL CONTENT of the video${transcriptionText ? ' (based on transcription)' : ''}
3. Match target audience interests
4. Are optimized for ${platform}
5. ${hashtagQuality}
6. Aim for ${hashtagCount} hashtags

Return JSON ONLY (no markdown):
{
  "title": "engaging title based on video content",
  "description": "compelling description summarizing what happens in the video WITHOUT hashtags",
  "hashtags": ["HashtagText", "WithoutHashSymbol"]
}`;

  const userPrompt = `${contentContext}

Niches: ${niche}
Target Audience: ${targetAudience}

Generate a compelling title, description, and ${hashtagCount} hashtags for ${platform}.${transcriptionText ? ' BASE YOUR RESPONSE ON THE TRANSCRIPTION - what is actually said in the video.' : ''}`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI analysis failed: ${errorText}`);
  }

  const result = await response.json();
  
  try {
    const content = result.choices[0].message.content;
    const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/```\n([\s\S]*?)\n```/);
    const jsonStr = jsonMatch ? jsonMatch[1] : content;
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error('Failed to parse AI response:', result.choices[0].message.content);
    return {
      title: "Engaging Content",
      description: videoDescription || "Must-watch content!",
      hashtags: [niche.replace(/\s+/g, ''), platform, 'viral']
    };
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requestData: ProcessingRequest = await req.json();
    console.log('🚀 Processing video for user:', requestData.userId);
    console.log('📝 Transcription text provided:', requestData.transcriptionText ? 'Yes' : 'No');
    console.log('🎨 Editor edits provided:', requestData.editorEdits ? 'Yes' : 'No');
    console.log('🎞️ Rendered video path:', requestData.renderedVideoPath || 'None (legacy flow)');
    const startTime = Date.now();
    
    // Fetch user email for tracking
    let userEmail = '';
    try {
      const { data: userData, error: userError } = await supabase.auth.admin.getUserById(requestData.userId);
      if (!userError && userData?.user?.email) {
        userEmail = userData.user.email;
        console.log('📧 User email:', userEmail);
      }
    } catch (emailErr) {
      console.error('Error fetching user email:', emailErr);
    }
    
    // Verify user has sufficient credits
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('credits')
      .eq('id', requestData.userId)
      .single();
    
    if (profileError || !profile) {
      throw new Error('Failed to verify user credits');
    }
    
    // Calculate required credits
    const parseTime = (time: string): number => {
      if (!time) return 0;
      const parts = time.split(':').map(p => parseInt(p) || 0);
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      return 0;
    };
    
    let videoDuration = 60;
    const startSeconds = parseTime(requestData.trimStart || '0:00');
    const endSeconds = requestData.trimEnd ? parseTime(requestData.trimEnd) : videoDuration;
    const trimmedDuration = endSeconds - startSeconds;
    
    let creditsRequired = 0;
    if (trimmedDuration <= 30) creditsRequired = 2;
    else if (trimmedDuration <= 60) creditsRequired = 4;
    else if (trimmedDuration <= 90) creditsRequired = 6;
    else creditsRequired = 10;
    
    if (requestData.includeSubtitles === true) creditsRequired += 2;
    
    if (profile.credits < creditsRequired) {
      throw new Error(`Insufficient credits. Required: ${creditsRequired}, Available: ${profile.credits}`);
    }
    
    // AI analysis using transcription if provided
    console.log('🤖 Running AI analysis...');
    if (requestData.transcriptionText) {
      console.log('📝 Using transcription for analysis:', requestData.transcriptionText.substring(0, 200) + '...');
    }
    
    const analysis = await analyzeVideoWithAI(
      requestData.niche,
      requestData.platform,
      requestData.targetAudience,
      requestData.videoDescription || 'Engaging video content',
      requestData.transcriptionText, // Pass transcription to AI
      requestData.subscriptionTier || 'free'
    );
    console.log('✅ AI analysis complete in', Date.now() - startTime, 'ms');

    // Generate simple subtitles if requested (no transcription needed)
    let srtContent = '';
    if (requestData.includeSubtitles === true) {
      const subtitles = generateSimpleSubtitles(
        analysis.description || requestData.videoDescription || analysis.title,
        trimmedDuration
      );
      srtContent = generateSRTFromSubtitles(subtitles);
      console.log('📝 Generated placeholder subtitles, length:', srtContent.length);
    }

    // Save to database including transcription text and user email
    const videoRecord: Record<string, unknown> = {
      user_id: requestData.userId,
      user_email: userEmail || null, // Store email for admin visibility
      original_video_path: requestData.videoPath,
      title: analysis.title || 'Untitled Video',
      description: analysis.description || '',
      niche: requestData.niche,
      platform: requestData.platform,
      aspect_ratio: requestData.aspectRatio,
      hashtags: analysis.hashtags || [],
      srt_subtitles: requestData.includeSubtitles ? srtContent : null,
      trim_start: requestData.trimStart || null,
      trim_end: requestData.trimEnd || null,
      transcription_text: requestData.transcriptionText || null, // Store transcription
      status: 'processing',
      editor_edits: requestData.editorEdits || null,
    };

    const { data: dbRecord, error: dbError } = await supabase
      .from('processed_videos')
      .insert(videoRecord)
      .select()
      .single();

    if (dbError) {
      console.error('Database insert error:', dbError);
      throw new Error('Failed to save video record');
    }
    
    console.log('💾 Video record saved:', dbRecord.id);

    // Get the original video URL for immediate display
    const { data: urlData } = supabase.storage
      .from('video-uploads')
      .getPublicUrl(requestData.videoPath);
    
    const originalUrl = urlData?.publicUrl;
    let processedUrl = originalUrl;
    let processedPath = requestData.videoPath;

    // If a client-rendered edited video was uploaded, use it directly
    if (requestData.renderedVideoPath) {
      console.log('🎬 Using client-rendered edited video:', requestData.renderedVideoPath);
      const { data: renderedUrlData } = supabase.storage
        .from('video-uploads')
        .getPublicUrl(requestData.renderedVideoPath);
      processedUrl = renderedUrlData?.publicUrl || originalUrl;
      processedPath = requestData.renderedVideoPath;

      // Free tier watermark: run through Cloudinary just for watermark
      const isFreeTier = !requestData.subscriptionTier || requestData.subscriptionTier === 'free';
      if (isFreeTier) {
        console.log('🏷️ Adding watermark to rendered video via Cloudinary...');
        try {
          const trimResponse = await fetch(`${supabaseUrl}/functions/v1/trim-video-cloudinary`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${supabaseServiceKey}`,
            },
            body: JSON.stringify({
              videoId: dbRecord.id,
              videoPath: requestData.renderedVideoPath,
              trimStart: '0:00',
              trimEnd: '99:99',
              subscriptionTier: 'free',
            }),
          });
          if (trimResponse.ok) {
            const trimResult = await trimResponse.json();
            if (trimResult.success && trimResult.processedVideoUrl) {
              processedUrl = trimResult.processedVideoUrl;
              processedPath = trimResult.processedVideoPath || processedPath;
            }
          }
        } catch (wmErr) {
          console.error('Watermark failed, using rendered video as-is:', wmErr);
        }
      }
    } else {
      // Legacy path: Cloudinary-based processing
      const hasTrimming = (requestData.trimStart && requestData.trimStart !== '0:00') || 
                          (requestData.trimEnd && requestData.trimEnd !== '');
      const needsAspectRatio = !!requestData.aspectRatio;
      const isFreeTier = !requestData.subscriptionTier || requestData.subscriptionTier === 'free';
      const hasEditorEdits = !!requestData.editorEdits && (
        (requestData.editorEdits.clips as any[])?.length > 1 ||
        (requestData.editorEdits.textOverlays as any[])?.length > 0 ||
        (requestData.editorEdits.audioTracks as any[])?.length > 0
      );
      const needsProcessing = hasTrimming || isFreeTier || needsAspectRatio || hasEditorEdits;
      
      if (needsProcessing) {
        console.log('🎬 Processing video via Cloudinary...', hasTrimming ? 'with trimming' : 'without trimming');
        
        try {
          const trimResponse = await fetch(`${supabaseUrl}/functions/v1/trim-video-cloudinary`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${supabaseServiceKey}`,
            },
            body: JSON.stringify({
              videoId: dbRecord.id,
              videoPath: requestData.videoPath,
              trimStart: requestData.trimStart || '0:00',
              trimEnd: requestData.trimEnd || `${Math.floor(videoDuration / 60)}:${videoDuration % 60}`,
              aspectRatio: requestData.aspectRatio || null,
              subscriptionTier: requestData.subscriptionTier || 'free',
              editorEdits: requestData.editorEdits || null,
            }),
          });

          if (!trimResponse.ok) {
            console.error('Process function error:', await trimResponse.text());
          } else {
            const trimResult = await trimResponse.json();
            if (trimResult.success && trimResult.processedVideoUrl) {
              processedUrl = trimResult.processedVideoUrl;
              processedPath = trimResult.processedVideoPath || processedPath;
            }
          }
        } catch (trimErr) {
          console.error('Error calling process function:', trimErr);
        }
      }
    }

    // Update with processed URL
    await supabase
      .from('processed_videos')
      .update({
        processed_video_url: processedUrl,
        processed_video_path: processedPath,
        status: 'completed'
      })
      .eq('id', dbRecord.id);

    const totalTime = Date.now() - startTime;
    console.log(`🎉 Video processing completed in ${totalTime}ms (${(totalTime/1000).toFixed(1)}s)`);

    return new Response(
      JSON.stringify({
        success: true,
        videoId: dbRecord.id,
        srtContent,
        analysis,
        transcriptionText: requestData.transcriptionText || null, // Return transcription
        videoPath: requestData.videoPath,
        processedVideoUrl: processedUrl, // Return the actual processed URL (trimmed if applicable)
        trimStart: requestData.trimStart,
        trimEnd: requestData.trimEnd,
        includeSubtitles: requestData.includeSubtitles,
        message: 'Video processed successfully!',
        processingTime: `${(totalTime/1000).toFixed(1)}s`,
        editingPlan: {
          title: analysis.title,
          description: analysis.description,
          hashtags: analysis.hashtags
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in process-video function:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Video processing failed',
        details: error.message 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
