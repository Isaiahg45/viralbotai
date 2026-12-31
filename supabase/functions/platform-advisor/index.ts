import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface PlatformAdvice {
  platforms: {
    name: string;
    score: number; // 1-10
    reason: string;
    bestPostingTime?: string;
  }[];
  targetAudience: {
    demographics: string;
    interests: string[];
    ageRange: string;
    tone: string;
  };
  contentTips: string[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { transcription, description, niche, fileName } = await req.json();

    if (!transcription && !description && !fileName) {
      return new Response(
        JSON.stringify({ error: 'No content provided for analysis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    const contentContext = transcription 
      ? `Video transcription: "${transcription.substring(0, 1500)}"`
      : description 
      ? `Video description: "${description}"`
      : `Video filename: "${fileName}"`;

    const nicheContext = niche ? `\nContent niche: ${niche}` : '';

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a social media marketing expert who helps content creators optimize their video distribution strategy. Analyze content and provide specific, actionable recommendations for platform selection and target audience identification. Always respond with valid JSON only.`
          },
          {
            role: "user",
            content: `Analyze this video content and recommend the best platforms to post on, along with detailed target audience insights:

${contentContext}${nicheContext}

Evaluate these platforms and score each (1-10) based on how well the content fits:
- TikTok (short-form, viral, Gen Z/Millennials)
- Instagram Reels (visual, lifestyle, 18-35 demographic)
- YouTube Shorts (discoverability, broader age range)
- LinkedIn (professional, B2B, career/business content)

Respond ONLY with this exact JSON format:
{
  "platforms": [
    {
      "name": "TikTok",
      "score": 8,
      "reason": "Brief explanation why this platform is good/bad for this content",
      "bestPostingTime": "7-9 PM EST weekdays"
    }
  ],
  "targetAudience": {
    "demographics": "Brief demographic description (e.g., 'Young professionals in tech')",
    "interests": ["interest1", "interest2", "interest3", "interest4", "interest5"],
    "ageRange": "18-34",
    "tone": "The tone that resonates (e.g., 'casual and humorous', 'professional and informative')"
  },
  "contentTips": [
    "Specific tip 1 for maximizing engagement",
    "Specific tip 2 based on content type",
    "Specific tip 3 for this audience"
  ]
}`
          }
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits exhausted. Please add more credits.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`AI request failed: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    // Parse the JSON response
    const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();
    const parsed: PlatformAdvice = JSON.parse(cleanedContent);

    // Sort platforms by score (highest first)
    parsed.platforms.sort((a, b) => b.score - a.score);

    return new Response(
      JSON.stringify(parsed),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Platform advisor error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
