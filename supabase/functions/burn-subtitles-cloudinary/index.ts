import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireVideoOwner, statusOf } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cloudinaryCloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME')!;
const cloudinaryApiKey = Deno.env.get('CLOUDINARY_API_KEY')!;
const cloudinaryApiSecret = Deno.env.get('CLOUDINARY_API_SECRET')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Convert SRT format to Cloudinary subtitle format
function parseSRT(srtContent: string) {
  const subtitles = [];
  const blocks = srtContent.trim().split('\n\n');
  
  for (const block of blocks) {
    const lines = block.split('\n');
    if (lines.length >= 3) {
      const timeMatch = lines[1].match(/(\d{2}):(\d{2}):(\d{2}),(\d{3}) --> (\d{2}):(\d{2}):(\d{2}),(\d{3})/);
      if (timeMatch) {
        const startTime = parseInt(timeMatch[1]) * 3600 + parseInt(timeMatch[2]) * 60 + parseInt(timeMatch[3]) + parseInt(timeMatch[4]) / 1000;
        const endTime = parseInt(timeMatch[5]) * 3600 + parseInt(timeMatch[6]) * 60 + parseInt(timeMatch[7]) + parseInt(timeMatch[8]) / 1000;
        const text = lines.slice(2).join(' ');
        
        subtitles.push({
          start: startTime,
          end: endTime,
          text: text
        });
      }
    }
  }
  
  return subtitles;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { videoId } = await req.json();
    await requireVideoOwner(req, videoId);
    console.log('🔥 Starting subtitle burning for video:', videoId);

    // Get video data from database
    const { data: videoData, error: fetchError } = await supabase
      .from('processed_videos')
      .select('*')
      .eq('id', videoId)
      .single();

    if (fetchError || !videoData) {
      throw new Error(`Video not found: ${fetchError?.message}`);
    }

    console.log('📹 Video data:', {
      path: videoData.original_video_path,
      hasSRT: !!videoData.srt_subtitles,
      srtLength: videoData.srt_subtitles?.length
    });

    // Get the original video URL
    const { data: { publicUrl } } = supabase.storage
      .from('video-uploads')
      .getPublicUrl(videoData.original_video_path);

    console.log('📺 Original video URL:', publicUrl);

    // Upload video to Cloudinary if not already there
    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/video/upload`,
      {
        method: 'POST',
        body: JSON.stringify({
          file: publicUrl,
          upload_preset: 'ml_default',
          resource_type: 'video',
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!uploadResponse.ok) {
      throw new Error(`Cloudinary upload failed: ${await uploadResponse.text()}`);
    }

    const uploadResult = await uploadResponse.json();
    const cloudinaryPublicId = uploadResult.public_id;
    console.log('☁️ Uploaded to Cloudinary:', cloudinaryPublicId);

    // Parse SRT subtitles
    const subtitles = parseSRT(videoData.srt_subtitles || '');
    console.log(`📝 Parsed ${subtitles.length} subtitle segments`);

    if (subtitles.length === 0) {
      console.log('⚠️ No subtitles to burn, using original video');
      
      // Just trim the video without subtitles
      const trimStart = videoData.trim_start || '0:00';
      const trimEnd = videoData.trim_end;
      
      const [startMin, startSec] = trimStart.split(':').map(Number);
      const startSeconds = startMin * 60 + startSec;
      
      let transformation = `so_${startSeconds}`;
      if (trimEnd) {
        const [endMin, endSec] = trimEnd.split(':').map(Number);
        const endSeconds = endMin * 60 + endSec;
        const duration = endSeconds - startSeconds;
        transformation += `,du_${duration}`;
      }
      
      const processedUrl = `https://res.cloudinary.com/${cloudinaryCloudName}/video/upload/${transformation}/${cloudinaryPublicId}.mp4`;
      
      // Update database with processed URL
      const { error: updateError } = await supabase
        .from('processed_videos')
        .update({
          processed_video_url: processedUrl,
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', videoId);

      if (updateError) {
        throw new Error(`Failed to update database: ${updateError.message}`);
      }

      console.log('✅ Video processed (trim only):', processedUrl);
      
      return new Response(
        JSON.stringify({
          success: true,
          processedUrl: processedUrl,
          message: 'Video trimmed successfully'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build Cloudinary transformation with subtitle overlays
    const trimStart = videoData.trim_start || '0:00';
    const trimEnd = videoData.trim_end;
    
    const [startMin, startSec] = trimStart.split(':').map(Number);
    const startSeconds = startMin * 60 + startSec;
    
    let baseTransformation = `so_${startSeconds}`;
    if (trimEnd) {
      const [endMin, endSec] = trimEnd.split(':').map(Number);
      const endSeconds = endMin * 60 + endSec;
      const duration = endSeconds - startSeconds;
      baseTransformation += `,du_${duration}`;
    }

    // Add subtitle overlays with proper timing
    const subtitleTransformations = subtitles.map((subtitle, index) => {
      const startOffset = subtitle.start - startSeconds; // Adjust for trim start
      const duration = subtitle.end - subtitle.start;
      
      // Encode text for URL
      const encodedText = encodeURIComponent(subtitle.text);
      
      // Create text overlay with timing
      return `l_text:Arial_40:${encodedText},co_rgb:FFFFFF,g_south,y_50,so_${startOffset.toFixed(1)},eo_${(startOffset + duration).toFixed(1)}`;
    }).join('/');

    // Combine all transformations
    const fullTransformation = `${baseTransformation}/${subtitleTransformations}`;
    const processedUrl = `https://res.cloudinary.com/${cloudinaryCloudName}/video/upload/${fullTransformation}/${cloudinaryPublicId}.mp4`;
    
    console.log('🎬 Generated Cloudinary URL with burned subtitles');

    // Update database with processed URL
    const { error: updateError } = await supabase
      .from('processed_videos')
      .update({
        processed_video_url: processedUrl,
        status: 'completed',
        updated_at: new Date().toISOString()
      })
      .eq('id', videoId);

    if (updateError) {
      throw new Error(`Failed to update database: ${updateError.message}`);
    }

    console.log('✅ Subtitles burned successfully!');
    console.log('Final URL:', processedUrl);

    return new Response(
      JSON.stringify({
        success: true,
        processedUrl: processedUrl,
        subtitleCount: subtitles.length,
        message: 'Subtitles burned successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Error burning subtitles:', error);
    return new Response(
      JSON.stringify({
        error: 'Subtitle burning failed',
        details: error.message
      }),
      {
        status: statusOf(error, 500),
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
