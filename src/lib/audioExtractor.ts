import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;

export async function loadFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) {
    return ffmpegInstance;
  }

  const ffmpeg = new FFmpeg();
  
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  });

  ffmpegInstance = ffmpeg;
  return ffmpeg;
}

export async function extractAudioFromVideo(videoFile: File): Promise<Blob> {
  console.log('Starting audio extraction from video...');
  console.log('Original video size:', videoFile.size, 'bytes');
  
  const ffmpeg = await loadFFmpeg();
  
  // Write the video file to FFmpeg's virtual file system
  await ffmpeg.writeFile('input.mp4', await fetchFile(videoFile));
  
  // Extract audio as MP3 (much smaller than video)
  // Using libmp3lame codec with good compression
  await ffmpeg.exec([
    '-i', 'input.mp4',
    '-vn', // No video
    '-acodec', 'libmp3lame',
    '-q:a', '2', // High quality audio
    'output.mp3'
  ]);
  
  // Read the output audio file
  const data = await ffmpeg.readFile('output.mp3') as Uint8Array;
  // Create a proper Uint8Array copy for the Blob
  const audioData = new Uint8Array(data);
  const audioBlob = new Blob([audioData], { type: 'audio/mpeg' });
  
  console.log('Audio extracted, size:', audioBlob.size, 'bytes');
  console.log('Size reduction:', ((1 - audioBlob.size / videoFile.size) * 100).toFixed(1) + '%');
  
  // Clean up
  await ffmpeg.deleteFile('input.mp4');
  await ffmpeg.deleteFile('output.mp3');
  
  return audioBlob;
}
