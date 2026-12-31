import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { assertOwnPath, requireUser, statusOf, useDailyLimit } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const openaiApiKey = Deno.env.get('OPENAI_API_KEY');

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function transcribeAudio(audioBlob: Blob, filename: string): Promise<any> {
  console.log('Starting transcription with OpenAI Whisper...');
  console.log('Audio blob size:', audioBlob.size, 'bytes');

  const formData = new FormData();
  formData.append('file', audioBlob, filename);
  formData.append('model', 'whisper-1');
  formData.append('response_format', 'verbose_json');
  formData.append('timestamp_granularities[]', 'word');

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiApiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI transcription failed: ${errorText}`);
  }

  const result = await response.json();
  console.log('✅ Transcription completed');
  return result;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const user = await requireUser(req);
    const { videoPath } = await req.json();
    assertOwnPath(user.id, videoPath);
    await useDailyLimit(user.id, 'transcribe-video', 60);
    console.log('Transcribing video:', videoPath);

    // Download video from storage
    const { data: videoData, error: downloadError } = await supabase.storage
      .from('video-uploads')
      .download(videoPath);

    if (downloadError) {
      throw new Error(`Failed to download video: ${downloadError.message}`);
    }

    console.log('Video downloaded, size:', videoData.size, 'bytes');

    // Transcribe the video file directly (Whisper accepts video files)
    const transcriptData = await transcribeAudio(
      videoData,
      videoPath.split('/').pop() || 'video.mp4'
    );

    console.log('Transcription text:', transcriptData.text);

    return new Response(
      JSON.stringify({
        success: true,
        text: transcriptData.text,
        words: transcriptData.words,
        duration: transcriptData.duration
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in transcribe-video function:', error);
    return new Response(
      JSON.stringify({
        error: 'Transcription failed',
        details: error.message
      }),
      {
        status: statusOf(error, 500),
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
