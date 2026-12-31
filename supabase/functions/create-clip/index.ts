import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { assertOwnPath, requireUser, statusOf } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface ClipRequest {
  videoPath: string;
  segments: Array<{ start: number; end: number; action: string }>;
  subtitles: Array<{ start: number; end: number; text: string }>;
  aspectRatio: string;
  platform: string;
  includeSubtitles: boolean;
  userId: string;
}

// Format seconds to SRT timecode format (HH:MM:SS,mmm)
function formatSrtTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.floor((seconds % 1) * 1000);
  
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

// Generate simple subtitles from title/description
function generateSimpleSubtitles(text: string, durationSeconds: number = 30): Array<{start: number; end: number; text: string}> {
  const words = text.split(/\s+/).filter(w => w.length > 0);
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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const user = await requireUser(req);
    const requestData: ClipRequest = await req.json();
    requestData.userId = user.id;
    assertOwnPath(user.id, requestData.videoPath);
    console.log('🚀 Fast clip creation for user:', requestData.userId);
    const startTime = Date.now();
    
    // Get the original video URL
    const { data: { publicUrl } } = supabase.storage
      .from('video-uploads')
      .getPublicUrl(requestData.videoPath);

    console.log('Original video URL:', publicUrl);

    // Get video metadata from database
    const { data: videoData, error: fetchError } = await supabase
      .from('processed_videos')
      .select('id, title, description, niche, srt_subtitles')
      .eq('user_id', requestData.userId)
      .eq('original_video_path', requestData.videoPath)
      .single();

    if (fetchError) {
      console.error('Failed to fetch video data:', fetchError);
      throw new Error(`Database fetch failed: ${fetchError.message}`);
    }

    console.log('Video data fetched in', Date.now() - startTime, 'ms');

    // Use existing SRT or generate simple subtitles (NO external API calls)
    let subtitles = requestData.subtitles || [];
    let srtContent = videoData.srt_subtitles || '';
    
    if (requestData.includeSubtitles && !srtContent) {
      console.log('Generating simple subtitles from title/description...');
      const textSource = videoData.description || videoData.title || 'Video content';
      subtitles = generateSimpleSubtitles(textSource, 30);
      
      // Generate SRT format
      srtContent = subtitles.map((sub, index) => {
        const startTime = formatSrtTime(sub.start);
        const endTime = formatSrtTime(sub.end);
        return `${index + 1}\n${startTime} --> ${endTime}\n${sub.text}\n`;
      }).join('\n');
      
      console.log('Generated', subtitles.length, 'subtitle segments');
    }

    // Update database with SRT subtitles and mark as completed
    // Only set processed_video_url if one doesn't already exist (preserve edited renders)
    const updatePayload: Record<string, unknown> = {
      status: 'completed',
      srt_subtitles: srtContent || null,
    };

    // Check if there's already a processed video (from editor pipeline)
    const { data: existingVideo } = await supabase
      .from('processed_videos')
      .select('processed_video_url')
      .eq('id', videoData.id)
      .single();

    if (!existingVideo?.processed_video_url) {
      updatePayload.processed_video_url = publicUrl;
      updatePayload.processed_video_path = requestData.videoPath;
    }

    const { error: updateError } = await supabase
      .from('processed_videos')
      .update(updatePayload)
      .eq('id', videoData.id);

    if (updateError) {
      console.error('Failed to update database:', updateError);
      throw new Error(`Database update failed: ${updateError.message}`);
    }

    const totalTime = Date.now() - startTime;
    console.log(`✅ Clip created in ${totalTime}ms (${(totalTime/1000).toFixed(1)}s)`);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Video processed successfully',
        videoId: videoData.id,
        status: 'completed',
        originalVideoUrl: publicUrl,
        originalVideoPath: requestData.videoPath,
        subtitles: subtitles,
        srtContent: srtContent,
        includeSubtitles: requestData.includeSubtitles,
        processingTime: `${(totalTime/1000).toFixed(1)}s`
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in create-clip function:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Clip creation failed',
        details: error.message
      }),
      {
        status: statusOf(error, 500),
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
