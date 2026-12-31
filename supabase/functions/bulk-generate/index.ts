import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface VideoInput {
  fileName: string;
  fileSize: number;
  transcription?: string;
  description?: string;
}

interface VideoOutput {
  fileName: string;
  status: 'success' | 'failed';
  caption?: string;
  hashtags?: string[];
  title?: string;
  audioSuggestion?: string;
  error?: string;
}

// Analyze video content to determine tone and vibe
function analyzeContentTone(transcription: string, fileName: string): { tone: string; vibe: string; isFunny: boolean; isSerious: boolean; isCool: boolean } {
  const lowerTranscription = transcription.toLowerCase();
  const lowerFileName = fileName.toLowerCase();
  
  // Funny indicators
  const funnyKeywords = ['lol', 'lmao', 'haha', 'funny', 'prank', 'joke', 'comedy', 'meme', 'fail', 'blooper', 'roast', 'skit', 'parody'];
  const isFunny = funnyKeywords.some(k => lowerTranscription.includes(k) || lowerFileName.includes(k));
  
  // Serious/motivational indicators
  const seriousKeywords = ['motivation', 'success', 'business', 'money', 'wealth', 'mindset', 'grind', 'hustle', 'focus', 'discipline', 'speech', 'debate', 'politics', 'news', 'serious', 'important', 'truth', 'real'];
  const isSerious = seriousKeywords.some(k => lowerTranscription.includes(k) || lowerFileName.includes(k));
  
  // Cool/edit/badass indicators  
  const coolKeywords = ['edit', 'sigma', 'alpha', 'beast', 'legend', 'goat', 'king', 'boss', 'powerful', 'cold', 'menace', 'dangerous', 'unstoppable', 'badass', 'epic', 'highlights', 'montage'];
  const isCool = coolKeywords.some(k => lowerTranscription.includes(k) || lowerFileName.includes(k));
  
  let tone = 'neutral';
  let vibe = 'engaging';
  
  if (isFunny) {
    tone = 'humorous';
    vibe = 'entertaining and lighthearted';
  } else if (isSerious || isCool) {
    tone = 'intense';
    vibe = 'powerful and impactful';
  }
  
  return { tone, vibe, isFunny, isSerious, isCool };
}

// Generate audio suggestions based on content analysis
function getAudioSuggestion(analysis: { isFunny: boolean; isSerious: boolean; isCool: boolean }, transcription: string): string {
  if (analysis.isFunny) {
    const funnyAudios = [
      "🎵 Use a trending TikTok funny sound like 'Oh No' or 'Curb Your Enthusiasm' theme for comedic timing",
      "🎵 Try viral comedy sounds: 'It's Corn', 'Spongebob Trap Remix', or 'Coffin Dance' for peak humor",
      "🎵 Use the 'Mexican OOF' sound, 'Bruh Sound Effect', or 'To Be Continued' meme audio",
      "🎵 Go with trending funny audios: 'What the Dog Doin', 'Emotional Damage', or quirky sound effects",
      "🎵 Try 'Wii Music', 'Mario Kart Sound Effects', or any viral comedic TikTok original sound"
    ];
    return funnyAudios[Math.floor(Math.random() * funnyAudios.length)];
  }
  
  if (analysis.isSerious || analysis.isCool) {
    const seriousAudios = [
      "🎵 Dark trap/drill beat - NLE Choppa, Lil Baby, or 21 Savage style for maximum impact",
      "🎵 Phonk/Memphis style beat with heavy 808s - perfect for sigma/powerful edits",
      "🎵 Use 'Industry Baby' by Lil Nas X, 'Money Trees' by Kendrick, or 'DNA' instrumental",
      "🎵 Dark orchestral hip-hop like 'Humble' by Kendrick or 'Sicko Mode' instrumental",
      "🎵 Try aggressive drill beats: 'HUMBLE.' remix, Pop Smoke type beat, or UK Drill instrumentals",
      "🎵 Epic motivational: 'Lose Yourself' by Eminem, 'All I Do Is Win', or dramatic orchestral trap"
    ];
    return seriousAudios[Math.floor(Math.random() * seriousAudios.length)];
  }
  
  // Default engaging audio suggestions
  const defaultAudios = [
    "🎵 Trending upbeat sound - check TikTok's current viral audio section for maximum reach",
    "🎵 Clean lo-fi hip hop beat for a chill, aesthetic vibe that performs well",
    "🎵 Modern pop instrumental - something catchy and rhythmic to hook viewers",
    "🎵 Cinematic background music to add emotional depth and keep viewers engaged"
  ];
  return defaultAudios[Math.floor(Math.random() * defaultAudios.length)];
}

async function processVideo(video: VideoInput, apiKey: string, niche?: string): Promise<VideoOutput> {
  try {
    const hasTranscription = video.transcription && video.transcription.length > 10;
    const hasDescription = video.description && video.description.length > 5;
    
    // Use description as fallback when there's no transcription
    const contentForAnalysis = video.transcription || video.description || video.fileName;
    const contentAnalysis = analyzeContentTone(contentForAnalysis, video.fileName);
    
    // Generate context-aware audio suggestion
    const smartAudioSuggestion = getAudioSuggestion(contentAnalysis, contentForAnalysis);
    
    const nicheContext = niche ? ` The content is in the "${niche}" niche.` : '';
    
    // Build context from available sources
    let contentContext = '';
    if (hasTranscription) {
      contentContext = `\n\nVIDEO TRANSCRIPTION (this is what is said in the video - use this to create accurate, relevant content):\n"${video.transcription!.substring(0, 1500)}"`;
    }
    if (hasDescription) {
      contentContext += `\n\nUSER DESCRIPTION (the creator described this video as):\n"${video.description}"`;
    }
    
    const toneGuidance = contentAnalysis.isFunny 
      ? '\n\nTONE: This appears to be FUNNY/COMEDIC content. Make the caption playful, use humor, and add funny emojis. Keep it light and entertaining.'
      : contentAnalysis.isSerious || contentAnalysis.isCool
      ? '\n\nTONE: This appears to be SERIOUS/POWERFUL content. Make the caption impactful, use strong language, and add fire/crown emojis. Keep it bold and commanding.'
      : '';
    
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a viral social media content expert specializing in short-form video content for TikTok, Instagram Reels, and YouTube Shorts. Generate highly engaging, platform-optimized content that drives views and engagement. Always respond with valid JSON only, no markdown formatting.`
          },
          {
            role: "user",
            content: `Generate viral social media content for a video file named "${video.fileName}".${nicheContext}${contentContext}${toneGuidance}

Based on the filename${hasTranscription ? ', video transcription' : ''}${hasDescription ? ', and user description' : ''}, create:
1. A catchy, engaging caption (2-3 sentences with appropriate emoji, conversational tone, strong call-to-action, match the content's energy)
2. 8-12 highly relevant and trending hashtags (without # symbol, mix of popular viral tags and niche-specific ones)
3. A scroll-stopping hook/title (short, attention-grabbing, creates curiosity or FOMO)

Note: I will provide the audio suggestion separately based on my analysis.

Respond ONLY with this exact JSON format:
{
  "caption": "your caption here",
  "hashtags": ["hashtag1", "hashtag2", "hashtag3", "hashtag4", "hashtag5", "hashtag6", "hashtag7", "hashtag8"],
  "title": "your title here"
}`
          }
        ],
        temperature: 0.8,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return { fileName: video.fileName, status: 'failed', error: 'Rate limit exceeded. Please try again later.' };
      }
      if (response.status === 402) {
        return { fileName: video.fileName, status: 'failed', error: 'AI credits exhausted. Please add more credits.' };
      }
      throw new Error(`AI request failed: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    // Parse the JSON response - handle potential markdown wrapping
    const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();
    const parsed = JSON.parse(cleanedContent);

    return {
      fileName: video.fileName,
      status: 'success',
      caption: parsed.caption,
      hashtags: parsed.hashtags,
      title: parsed.title,
      audioSuggestion: smartAudioSuggestion
    };

  } catch (videoError) {
    console.error(`Error processing ${video.fileName}:`, videoError);
    return {
      fileName: video.fileName,
      status: 'failed',
      error: videoError instanceof Error ? videoError.message : 'Failed to generate content'
    };
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { videos, niche } = await req.json() as { videos: VideoInput[]; niche?: string };

    if (!videos || !Array.isArray(videos) || videos.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No videos provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (videos.length > 15) {
      return new Response(
        JSON.stringify({ error: 'Maximum 15 videos allowed per batch' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    // Process all videos in parallel for maximum speed
    const results = await Promise.all(
      videos.map(video => processVideo(video, OPENAI_API_KEY, niche))
    );

    return new Response(
      JSON.stringify({ results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Bulk generate error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
