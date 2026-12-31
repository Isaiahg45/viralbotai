# ViralBot AI

ViralBot AI helps content creators get short videos ready to post. Upload a clip, edit it in the browser, and get a title, description and hashtags based on what is actually said in the video.

**Live site:** [viralbotai.app](https://viralbotai.app)

## Features

- **AI titles, descriptions and hashtags:** the audio is transcribed, then the transcript, niche, platform and target audience are used to write the post copy.
- **In-browser video editor:** split, crop, add text overlays and audio, with undo and redo.
- **Bulk upload:** process 3 to 15 videos in one batch.
- **Audio suggestions:** song ideas matched to the video.
- **Accounts and billing:** sign-in, usage credits and paid plans through Stripe.

Connecting social accounts and posting directly to them is not finished yet.

## How it works

1. Edits are rendered in the browser with the Canvas and MediaRecorder APIs.
2. The video goes to Supabase Storage using resumable uploads, so large files can recover from a dropped connection.
3. A Supabase Edge Function sends the upload to OpenAI Whisper for a transcript.
4. A second function passes the transcript to OpenAI, which returns the title, description and hashtags as JSON.
5. The results are saved to Postgres and shown on the dashboard.

For bulk uploads, FFmpeg.wasm extracts the audio in the browser first, so only a small audio file has to be transcribed.

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions) |
| AI | OpenAI (Whisper and GPT-4o mini) |
| Video | FFmpeg.wasm, Canvas, MediaRecorder |
| Payments and email | Stripe, Resend |

## Run it locally

You need Node.js and npm.

```sh
git clone https://github.com/Isaiahg45/viralbotai.git
cd viralbotai
npm install
npm run dev
```

The AI, payment and email features run as Supabase Edge Functions and need their own API keys, set as Supabase secrets.

## Project structure

```text
src/pages            App pages (create, bulk upload, dashboard, pricing)
src/components       UI, including the video editor
src/lib              Rendering, audio extraction and uploads
supabase/functions   Transcription, AI, billing and email functions
supabase/migrations  Database schema and access rules
```
