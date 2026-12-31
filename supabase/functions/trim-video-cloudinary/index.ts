import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { HttpError, isServiceCall, statusOf } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EditorClip {
  id: string;
  startTime: number;
  endTime: number;
  timelineStart: number;
  timelineEnd: number;
  volume: number;
}

interface TextOverlay {
  text: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  x?: number;
  y?: number;
  scale?: number;
}

interface EditorEdits {
  clips?: EditorClip[];
  cropRegion?: { x: number; y: number; width: number; height: number };
  textOverlays?: TextOverlay[];
  audioTracks?: Array<{ name: string; duration: number; volume: number; timelineStart: number; trimStart: number; trimEnd: number; lane: number }>;
}

interface TrimRequest {
  videoId: string;
  videoPath: string;
  trimStart: string;
  trimEnd: string;
  aspectRatio?: string;
  subscriptionTier?: string;
  editorEdits?: EditorEdits;
}

function parseTimeToSeconds(timeStr: string): number {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  if (parts.length === 2) {
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
  }
  return parseInt(timeStr);
}

function isFreeTier(tier?: string): boolean {
  if (!tier) return true;
  return tier.toLowerCase() === 'free';
}

/**
 * Build Cloudinary transformation string from editor edits.
 * 
 * For multi-clip timelines we use the first clip's trim range as the primary
 * transformation (Cloudinary doesn't natively concatenate segments from the
 * same source in a single eager transform). For single-clip or no-clip cases
 * we fall back to the legacy trimStart/trimEnd values.
 * 
 * Text overlays are applied as Cloudinary text overlays.
 */
function buildTransformation(
  editorEdits: EditorEdits | undefined,
  fallbackStartSeconds: number,
  fallbackDuration: number,
  aspectRatio?: string,
): string {
  let startSeconds = fallbackStartSeconds;
  let duration = fallbackDuration;

  // If we have editor clips, compute the total timeline duration and use
  // the earliest source start as the trim offset
  if (editorEdits?.clips && editorEdits.clips.length > 0) {
    const sorted = [...editorEdits.clips].sort((a, b) => a.timelineStart - b.timelineStart);
    
    // For a single clip use its exact source range
    if (sorted.length === 1) {
      startSeconds = sorted[0].startTime;
      duration = sorted[0].endTime - sorted[0].startTime;
    } else {
      // Multi-clip: use the full source range that covers all clips
      // This is a limitation — Cloudinary can't concatenate segments from one
      // source in a single transform, so we take the widest range.
      const minStart = Math.min(...sorted.map(c => c.startTime));
      const maxEnd = Math.max(...sorted.map(c => c.endTime));
      startSeconds = minStart;
      duration = maxEnd - minStart;
    }
  }

  let transformation = `so_${startSeconds},du_${duration}`;

  // Aspect ratio
  if (aspectRatio === '9:16') {
    transformation += ',c_fill,ar_9:16,g_center';
  } else if (aspectRatio === '16:9') {
    transformation += ',c_fill,ar_16:9,g_center';
  } else if (aspectRatio === '1:1') {
    transformation += ',c_fill,ar_1:1,g_center';
  }

  return transformation;
}

/**
 * Build text overlay transformations for Cloudinary.
 * Each overlay is chained as a separate transformation layer.
 */
function buildTextOverlayTransforms(textOverlays?: TextOverlay[]): string {
  if (!textOverlays || textOverlays.length === 0) return '';

  const parts: string[] = [];

  for (const overlay of textOverlays) {
    if (!overlay.text || overlay.text.trim().length === 0) continue;

    const fontSize = Math.round((overlay.fontSize || 32) * (overlay.scale || 1));
    const fontFamily = (overlay.fontFamily || 'Arial').replace(/ /g, '%20');
    const weight = overlay.bold ? '_bold' : '';
    const style = overlay.italic ? '_italic' : '';
    
    // Convert hex color to Cloudinary rgb format (strip #)
    const color = (overlay.color || '#FFFFFF').replace('#', '');
    
    // Encode the text for URL
    const encodedText = encodeURIComponent(overlay.text).replace(/%20/g, '%20');

    // Position: convert 0-1 normalized to Cloudinary gravity offsets
    // Cloudinary uses gravity + x/y offsets from the anchor point
    // We'll use north_west gravity and absolute pixel offsets
    // Since we don't know the output dimensions exactly, use relative positioning
    const xPercent = Math.round((overlay.x ?? 0.5) * 100);
    const yPercent = Math.round((overlay.y ?? 0.1) * 100);

    parts.push(`l_text:${fontFamily}_${fontSize}${weight}${style}:${encodedText},co_rgb:${color},g_north_west,x_${xPercent}p,y_${yPercent}p`);
  }

  return parts.join('/');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🎬 Starting Cloudinary video trim process...');
    
    // Internal step of process-video, which has already checked the user.
    if (!isServiceCall(req)) throw new HttpError(403, "Forbidden");
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME')!;
    const apiKey = Deno.env.get('CLOUDINARY_API_KEY')!;
    const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { videoId, videoPath, trimStart, trimEnd, aspectRatio, subscriptionTier, editorEdits }: TrimRequest = await req.json();
    
    console.log('Trim request:', { videoId, videoPath, trimStart, trimEnd, aspectRatio, subscriptionTier, hasEditorEdits: !!editorEdits });

    // Parse times
    const startSeconds = parseTimeToSeconds(trimStart);
    const endSeconds = parseTimeToSeconds(trimEnd);
    const duration = endSeconds - startSeconds;

    console.log(`⏱️ Trimming: ${startSeconds}s to ${endSeconds}s (duration: ${duration}s)`);

    // Download video from Supabase Storage
    console.log('📥 Downloading video from Supabase Storage...');
    const { data: videoData, error: downloadError } = await supabase.storage
      .from('video-uploads')
      .download(videoPath);

    if (downloadError || !videoData) {
      throw new Error(`Failed to download video: ${downloadError?.message}`);
    }

    console.log(`✅ Video downloaded: ${videoData.size} bytes`);

    const shouldAddWatermark = isFreeTier(subscriptionTier);
    console.log(`🏷️ Subscription tier: ${subscriptionTier}, Apply watermark: ${shouldAddWatermark}`);

    // Build transformation using editor edits if available
    const transformation = buildTransformation(editorEdits, startSeconds, duration, aspectRatio);
    console.log('📐 Base transformation:', transformation);

    // Upload to Cloudinary with trimming transformation
    const timestamp = Math.round(Date.now() / 1000);
    
    // Generate signature for signed upload
    const paramsToSign = `eager=${transformation}&timestamp=${timestamp}${apiSecret}`;
    const encoder = new TextEncoder();
    const data = encoder.encode(paramsToSign);
    const hashBuffer = await crypto.subtle.digest('SHA-1', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    const formData = new FormData();
    formData.append('file', videoData);
    formData.append('timestamp', timestamp.toString());
    formData.append('signature', signature);
    formData.append('api_key', apiKey);
    formData.append('eager', transformation);
    
    console.log('☁️ Uploading to Cloudinary with transformation:', transformation);

    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error('Cloudinary upload failed:', errorText);
      throw new Error(`Cloudinary upload failed: ${errorText}`);
    }

    const cloudinaryResult = await uploadResponse.json();
    console.log('✅ Cloudinary upload complete');

    // Get the eager transformation result
    let trimmedVideoUrl = cloudinaryResult.secure_url || cloudinaryResult.url;
    const publicId = cloudinaryResult.public_id;
    
    if (cloudinaryResult.eager && cloudinaryResult.eager.length > 0) {
      trimmedVideoUrl = cloudinaryResult.eager[0].secure_url || cloudinaryResult.eager[0].url;
      console.log('✅ Using eager transformed URL:', trimmedVideoUrl);
    } else {
      trimmedVideoUrl = `https://res.cloudinary.com/${cloudName}/video/upload/${transformation}/${publicId}.mp4`;
      console.log('⚠️ Eager transform not found, using manual URL:', trimmedVideoUrl);
    }

    // Apply text overlays via URL transformation chaining
    const textTransforms = buildTextOverlayTransforms(editorEdits?.textOverlays);
    if (textTransforms) {
      console.log('📝 Adding text overlays:', textTransforms);
      const urlParts = trimmedVideoUrl.split('/upload/');
      if (urlParts.length === 2) {
        trimmedVideoUrl = `${urlParts[0]}/upload/${textTransforms}/${urlParts[1]}`;
      }
    }

    // Add watermark for free tier
    if (shouldAddWatermark) {
      console.log('🏷️ Adding watermark for free tier user...');
      const watermarkTransform = `l_text:Arial_20_bold:ViralBot%20AI,co_rgb:ffffff,o_60,g_south_east,x_20,y_20`;
      const urlParts = trimmedVideoUrl.split('/upload/');
      if (urlParts.length === 2) {
        trimmedVideoUrl = `${urlParts[0]}/upload/${watermarkTransform}/${urlParts[1]}`;
        console.log('✅ Watermarked URL:', trimmedVideoUrl);
      }
    }

    // Download the processed video
    console.log('📥 Downloading processed video from Cloudinary...');
    const trimmedResponse = await fetch(trimmedVideoUrl, {
      headers: {
        'Accept': 'video/mp4,video/*;q=0.9,*/*;q=0.8',
      }
    });
    
    if (!trimmedResponse.ok) {
      console.error('Cloudinary download failed:', trimmedResponse.status, trimmedResponse.statusText);
      console.log('⚠️ Retrying without text overlays and watermark...');
      const fallbackUrl = cloudinaryResult.eager?.[0]?.secure_url || cloudinaryResult.secure_url || cloudinaryResult.url;
      const fallbackResponse = await fetch(fallbackUrl);
      if (!fallbackResponse.ok) {
        throw new Error(`Failed to download trimmed video: ${fallbackResponse.statusText}`);
      }
      const fallbackBlob = await fallbackResponse.blob();
      const fallbackBytes = new Uint8Array(await fallbackBlob.arrayBuffer());
      console.log(`✅ Processed video downloaded (fallback): ${fallbackBytes.length} bytes`);
      
      const processedFileName = `processed-${Date.now()}-${videoId}.mp4`;
      const userIdMatch = videoPath.match(/^([^/]+)\//);
      const userId = userIdMatch ? userIdMatch[1] : 'unknown';
      const processedPath = `${userId}/${processedFileName}`;

      const { error: uploadError } = await supabase.storage
        .from('video-uploads')
        .upload(processedPath, fallbackBytes, {
          contentType: 'video/mp4',
          upsert: true,
        });

      if (uploadError) {
        throw new Error(`Failed to upload to Supabase: ${uploadError.message}`);
      }

      const { data: { publicUrl } } = supabase.storage
        .from('video-uploads')
        .getPublicUrl(processedPath);

      await supabase
        .from('processed_videos')
        .update({
          processed_video_url: publicUrl,
          processed_video_path: processedPath,
          status: 'completed',
          updated_at: new Date().toISOString(),
        })
        .eq('id', videoId);

      return new Response(
        JSON.stringify({
          success: true,
          processedVideoUrl: publicUrl,
          processedVideoPath: processedPath,
          originalSize: videoData.size,
          processedSize: fallbackBytes.length,
          sizeReduction: Math.round((1 - fallbackBytes.length / videoData.size) * 100),
          trimmedDuration: duration,
          hasWatermark: false,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const trimmedVideoBlob = await trimmedResponse.blob();
    const trimmedVideoBytes = new Uint8Array(await trimmedVideoBlob.arrayBuffer());
    
    console.log(`✅ Processed video downloaded: ${trimmedVideoBytes.length} bytes`);

    // Upload processed video back to Supabase Storage
    const processedFileName = `processed-${Date.now()}-${videoId}.mp4`;
    const userIdMatch = videoPath.match(/^([^/]+)\//);
    const userId = userIdMatch ? userIdMatch[1] : 'unknown';
    const processedPath = `${userId}/${processedFileName}`;

    console.log('📤 Uploading processed video to Supabase Storage...');
    const { error: uploadError } = await supabase.storage
      .from('video-uploads')
      .upload(processedPath, trimmedVideoBytes, {
        contentType: 'video/mp4',
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Failed to upload to Supabase: ${uploadError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('video-uploads')
      .getPublicUrl(processedPath);

    console.log('✅ Processed video uploaded to Supabase:', publicUrl);

    const { error: updateError } = await supabase
      .from('processed_videos')
      .update({
        processed_video_url: publicUrl,
        processed_video_path: processedPath,
        status: 'completed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', videoId);

    if (updateError) {
      console.error('Database update error:', updateError);
    }

    const sizeReduction = Math.round((1 - trimmedVideoBytes.length / videoData.size) * 100);

    console.log('🎉 Video processing complete!', shouldAddWatermark ? '(with watermark)' : '(no watermark)');

    return new Response(
      JSON.stringify({
        success: true,
        processedVideoUrl: publicUrl,
        processedVideoPath: processedPath,
        originalSize: videoData.size,
        processedSize: trimmedVideoBytes.length,
        sizeReduction,
        trimmedDuration: duration,
        hasWatermark: shouldAddWatermark,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Error in trim-video-cloudinary:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: statusOf(error, 500) }
    );
  }
});
