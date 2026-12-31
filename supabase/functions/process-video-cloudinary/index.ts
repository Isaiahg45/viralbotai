import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { requireVideoOwner, statusOf } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { videoId } = await req.json()
    await requireVideoOwner(req, videoId);
    console.log('Processing video with Cloudinary:', videoId)

    // Get Cloudinary credentials
    const CLOUDINARY_CLOUD_NAME = Deno.env.get('CLOUDINARY_CLOUD_NAME')
    const CLOUDINARY_API_KEY = Deno.env.get('CLOUDINARY_API_KEY')
    const CLOUDINARY_API_SECRET = Deno.env.get('CLOUDINARY_API_SECRET')

    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw new Error('Cloudinary credentials not configured')
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Initialize encoder for signature generation (needed early for SRT upload)
    const encoder = new TextEncoder()

    // Get video data from database
    const { data: videoData, error: videoError } = await supabase
      .from('processed_videos')
      .select('*')
      .eq('id', videoId)
      .single()

    if (videoError || !videoData) {
      throw new Error('Video not found')
    }

    console.log('Video data:', { 
      hasTrim: !!(videoData.trim_start || videoData.trim_end),
      hasSubtitles: !!videoData.srt_subtitles,
      trimStart: videoData.trim_start,
      trimEnd: videoData.trim_end
    })

    // Get Replicate API key
    const REPLICATE_API_KEY = Deno.env.get('REPLICATE_API_KEY')
    if (!REPLICATE_API_KEY) {
      throw new Error('Replicate API key not configured')
    }

    // Download video from Supabase Storage
    const videoPath = videoData.original_video_path
    if (!videoPath) {
      throw new Error('Invalid video path')
    }

    console.log('Downloading video from storage:', videoPath)
    const { data: videoBlob, error: downloadError } = await supabase
      .storage
      .from('video-uploads')
      .download(videoPath)

    if (downloadError || !videoBlob) {
      throw new Error('Failed to download video')
    }

    console.log('Video downloaded, size:', videoBlob.size, 'bytes')

    // Get signed URL for the video
    const { data: signedUrlData, error: signedUrlError } = await supabase
      .storage
      .from('video-uploads')
      .createSignedUrl(videoPath, 3600)

    if (signedUrlError || !signedUrlData) {
      throw new Error('Failed to create signed URL')
    }

    const videoUrl = signedUrlData.signedUrl
    console.log('Video URL for processing:', videoUrl)

    // Parse trim times
    const parseTime = (time: string | null): number | null => {
      if (!time) return null
      const [minutes, seconds] = time.split(':').map(Number)
      return minutes * 60 + seconds
    }

    const trimStart = parseTime(videoData.trim_start)
    const trimEnd = parseTime(videoData.trim_end)
    console.log('Trim times (seconds):', { trimStart, trimEnd })

    // Check if we need to trim the video
    const needsTrimming = trimStart !== null || trimEnd !== null
    
    console.log('Uploading video to Cloudinary with eager transformation...')
    
    // Generate timestamp for signed upload
    const timestamp = Math.floor(Date.now() / 1000)
    
    // Build eager transformation if trimming is needed
    let eagerParam = ''
    if (needsTrimming) {
      const startSeconds = trimStart || 0
      const duration = (trimEnd || 0) - startSeconds
      
      console.log(`Eager transformation: start=${startSeconds}s, duration=${duration}s`)
      
      // Use so_ (start offset) and du_ (duration) for trimming
      // This creates a NEW video asset that is physically trimmed
      eagerParam = `so_${startSeconds},du_${duration}`
    }
    
    // Prepare params to sign
    const paramsToSign = needsTrimming 
      ? `eager=${eagerParam}&timestamp=${timestamp}`
      : `timestamp=${timestamp}`
    
    // Create signature using SHA-1
    const signatureString = `${paramsToSign}${CLOUDINARY_API_SECRET}`
    const msgUint8 = encoder.encode(signatureString)
    const hashBuffer = await crypto.subtle.digest('SHA-1', msgUint8)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
    
    const uploadFormData = new FormData()
    uploadFormData.append('file', videoBlob)
    uploadFormData.append('timestamp', timestamp.toString())
    uploadFormData.append('signature', signature)
    uploadFormData.append('api_key', CLOUDINARY_API_KEY)
    
    if (needsTrimming) {
      uploadFormData.append('eager', eagerParam)
    }
    
    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/video/upload`,
      {
        method: 'POST',
        body: uploadFormData,
      }
    )

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text()
      console.error('Cloudinary upload error:', errorText)
      throw new Error(`Failed to upload video to Cloudinary: ${errorText}`)
    }

    const uploadData = await uploadResponse.json()
    const publicId = uploadData.public_id
    console.log('Video uploaded to Cloudinary:', publicId)
    console.log('Upload response:', JSON.stringify(uploadData, null, 2))

    let processedVideoUrl: string
    let processedVideoBlob: Blob
    
    if (needsTrimming && uploadData.eager && uploadData.eager.length > 0) {
      // Use the eager transformed video
      const eagerUrl = uploadData.eager[0].secure_url
      console.log('Using eager transformed video:', eagerUrl)
      
      // Download the transformed video
      console.log('Downloading trimmed video from Cloudinary...')
      const transformedResponse = await fetch(eagerUrl)
      
      if (!transformedResponse.ok) {
        console.error('Failed to download transformed video:', transformedResponse.status)
        throw new Error(`Failed to download transformed video: ${transformedResponse.status}`)
      }
      
      processedVideoBlob = await transformedResponse.blob()
      processedVideoUrl = eagerUrl
      console.log('Trimmed video downloaded, size:', processedVideoBlob.size, 'bytes')
    } else {
      // No trimming or eager transformation not ready - use original
      processedVideoUrl = uploadData.secure_url
      console.log('Using original video from Cloudinary...')
      const originalResponse = await fetch(processedVideoUrl)
      
      if (!originalResponse.ok) {
        throw new Error(`Failed to download original video: ${originalResponse.status}`)
      }
      
      processedVideoBlob = await originalResponse.blob()
      console.log('Original video downloaded, size:', processedVideoBlob.size, 'bytes')
    }

    // Handle subtitles if needed
    if (videoData.srt_subtitles) {
      console.log('Adding subtitles using Cloudinary overlay...')
      
      // Upload SRT file to Cloudinary
      const srtBlob = new Blob([videoData.srt_subtitles], { type: 'text/plain' })
      const srtTimestamp = Math.floor(Date.now() / 1000)
      const srtParamsToSign = `timestamp=${srtTimestamp}`
      const srtSignatureString = `${srtParamsToSign}${CLOUDINARY_API_SECRET}`
      const srtMsgUint8 = encoder.encode(srtSignatureString)
      const srtHashBuffer = await crypto.subtle.digest('SHA-1', srtMsgUint8)
      const srtHashArray = Array.from(new Uint8Array(srtHashBuffer))
      const srtSignature = srtHashArray.map(b => b.toString(16).padStart(2, '0')).join('')
      
      const srtFormData = new FormData()
      srtFormData.append('file', srtBlob)
      srtFormData.append('timestamp', srtTimestamp.toString())
      srtFormData.append('signature', srtSignature)
      srtFormData.append('api_key', CLOUDINARY_API_KEY)
      
      const srtUploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/raw/upload`,
        {
          method: 'POST',
          body: srtFormData,
        }
      )
      
      if (srtUploadResponse.ok) {
        const srtUploadData = await srtUploadResponse.json()
        const srtPublicId = srtUploadData.public_id
        console.log('SRT uploaded to Cloudinary:', srtPublicId)
        
        // Build transformation for video with subtitles
        const baseTransformation = needsTrimming 
          ? `so_${trimStart || 0},eo_${trimEnd || 0},du_${(trimEnd || 0) - (trimStart || 0)}`
          : ''
        const subtitleTransformation = `l_subtitles:${srtPublicId.replace(/\//g, ':')}`
        const fullTransformation = baseTransformation 
          ? `${baseTransformation}/${subtitleTransformation}`
          : subtitleTransformation
        
        const subtitledUrl = `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/video/upload/${fullTransformation}/${publicId}.mp4`
        
        console.log('Downloading video with subtitles from Cloudinary...')
        const subtitledResponse = await fetch(subtitledUrl)
        
        if (subtitledResponse.ok) {
          processedVideoBlob = await subtitledResponse.blob()
          processedVideoUrl = subtitledUrl
          console.log('Video with subtitles downloaded, size:', processedVideoBlob.size, 'bytes')
        } else {
          console.error('Failed to download subtitled video, continuing without subtitles')
        }
      } else {
        console.error('Failed to upload SRT file, continuing without subtitles')
      }
    }

    console.log('Final processed video URL:', processedVideoUrl)

    // Prepare final blob for upload
    const finalProcessedBlob = processedVideoBlob
    const processedSize = processedVideoBlob.size
    
    console.log('Original size:', videoBlob.size, 'bytes')
    
    // Upload processed video to Supabase Storage
    const processedFileName = `processed-${Date.now()}-${videoData.id}.mp4`
    const processedPath = `${videoData.user_id}/${processedFileName}`
    
    console.log('Uploading processed video to Supabase Storage:', processedPath)
    const { error: uploadError } = await supabase.storage
      .from('video-uploads')
      .upload(processedPath, finalProcessedBlob, {
        contentType: 'video/mp4',
        upsert: false
      })
    
    if (uploadError) {
      console.error('Failed to upload processed video to Supabase:', uploadError)
      throw new Error('Failed to upload processed video to storage')
    }
    
    // Get public URL for the processed video
    const { data: urlData } = supabase.storage
      .from('video-uploads')
      .getPublicUrl(processedPath)
    
    const finalProcessedUrl = urlData.publicUrl
    console.log('Final processed video URL:', finalProcessedUrl)

    // Update database with processed video URL and path
    const { error: updateError } = await supabase
      .from('processed_videos')
      .update({
        processed_video_url: finalProcessedUrl,
        processed_video_path: processedPath,
        status: 'completed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', videoId)

    if (updateError) {
      console.error('Failed to update database:', updateError)
      throw new Error('Failed to update video record')
    }

    console.log('✅ Video processing completed successfully')
    console.log('Processed video stored at:', processedPath)

    return new Response(
      JSON.stringify({
        success: true,
        processedVideoUrl: finalProcessedUrl,
        processedVideoPath: processedPath,
        originalSize: videoBlob.size,
        processedSize,
        sizeReduction: Math.round((1 - processedSize / videoBlob.size) * 100)
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error: any) {
    console.error('Error processing video:', error)
    return new Response(
      JSON.stringify({
        error: error.message || 'Unknown error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: statusOf(error, 500),
      }
    )
  }
})
