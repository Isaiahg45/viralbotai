import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { requireVideoOwner, statusOf } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { videoId } = await req.json();
    await requireVideoOwner(req, videoId);
    console.log('🚀 Fast subtitle processing for video:', videoId);
    const startTime = Date.now();

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Fetch video data
    const { data: videoData, error: videoError } = await supabase
      .from('processed_videos')
      .select('*')
      .eq('id', videoId)
      .single();

    if (videoError || !videoData) {
      throw new Error('Video not found');
    }

    console.log('Video data fetched');

    // Get the original video URL
    const { data: urlData } = supabase.storage
      .from('video-uploads')
      .getPublicUrl(videoData.original_video_path);

    if (!urlData?.publicUrl) {
      throw new Error('Failed to get video URL');
    }

    // Mark as completed immediately - subtitles will be rendered client-side
    // This avoids slow Replicate FFmpeg processing
    const { error: updateError } = await supabase
      .from('processed_videos')
      .update({
        processed_video_url: urlData.publicUrl,
        processed_video_path: videoData.original_video_path,
        status: 'completed',
        updated_at: new Date().toISOString()
      })
      .eq('id', videoId);

    if (updateError) {
      console.error('Database update error:', updateError);
      throw new Error('Failed to update database');
    }

    const totalTime = Date.now() - startTime;
    console.log(`✅ Video completed in ${totalTime}ms`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        processedUrl: urlData.publicUrl,
        message: 'Video ready with subtitles available',
        processingTime: `${totalTime}ms`,
        note: 'Subtitles stored in SRT format for client-side rendering'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in burn-subtitles-ffmpeg:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: statusOf(error, 500),
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
