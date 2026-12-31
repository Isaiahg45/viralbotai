# ViralBotAI - Feature Documentation

## ✅ Implemented Features

### 1. AI Subtitle Generator (FULLY WORKING)
- **Transcription**: Uses OpenAI Whisper API for accurate speech-to-text
- **Word-Level Timestamps**: Generates precise timing for each word
- **SRT Format**: Creates standard SRT subtitle files
- **Visual Styling**: Subtitles are burned into video with:
  - Arial Bold font, size 28
  - White text with black outline (3px)
  - Shadow for better visibility
  - Bottom-center alignment with 40px margin
  - Improved contrast for readability
- **Synchronization**: Perfectly synced with audio using Whisper timestamps
- **Embedded Output**: Subtitles are permanently burned into the exported video

**How it works:**
1. User uploads video
2. Backend extracts audio and sends to OpenAI Whisper
3. Whisper returns transcript with word-level timestamps
4. SRT file is generated from timestamps
5. VideoProcessor burns subtitles into video using FFmpeg

### 2. Hashtag Generator (FULLY WORKING)
- **AI Analysis**: Uses GPT-4o mini to analyze video content
- **Niche-Based**: Generates hashtags based on selected niche
- **Transcript Analysis**: Analyzes actual video transcript for context-specific tags
- **Optimized Output**: Returns 5-15 hashtags for maximum engagement
- **Platform-Aware**: Considers target platform (TikTok, Instagram, YouTube, etc.)

**How it works:**
1. Video is transcribed using Whisper
2. Transcript + niche are sent to AI
3. AI generates relevant, trending hashtags
4. Hashtags are displayed in video results

### 3. Video Trimming Tool (NEWLY ADDED)
- **Manual Time Selection**: Users can specify start and end times
- **Format**: MM:SS format (e.g., 01:30 for 1 minute 30 seconds)
- **FFmpeg Integration**: Uses FFmpeg `-ss` and `-to` parameters for precise trimming
- **Subtitle Sync**: Maintains subtitle synchronization after trimming
- **Optional**: Leave blank to use full video

**How to use:**
1. Enter start time (e.g., 00:15)
2. Enter end time (e.g., 01:00)
3. Video will be trimmed to that range during processing
4. Subtitles automatically adjust to trimmed timeline

### 4. AI Video Analysis
- **Title Generation**: AI creates engaging, platform-specific titles
- **Description Writing**: Generates compelling video descriptions
- **Content Analysis**: Identifies key moments and themes
- **Multi-Language Support**: Works in English, Spanish, French, German, Portuguese, and more

## 🔧 Technical Stack

### Frontend
- **React + TypeScript**: Modern, type-safe UI
- **FFmpeg.wasm**: In-browser video processing
- **Tailwind CSS**: Responsive design system

### Backend (Supabase Edge Functions)
- **process-video**: Main video analysis function
  - Audio extraction
  - Whisper transcription
  - AI analysis with GPT-4o mini
  - SRT generation
- **create-clip**: Video compilation (not trimming)

### AI Services
- **OpenAI Whisper**: Speech-to-text transcription
- **OpenAI GPT-4o mini**: Content analysis, hashtags, titles

### Storage
- **Supabase Storage**: Video file storage
- **Supabase Database**: Video metadata, subtitles, analysis results

## 📝 User Workflow

1. **Upload Video**
   - Max 50MB per file
   - Supports MP4, MOV, AVI, WebM

2. **Configure Settings**
   - Select niche
   - Choose platform (TikTok, Instagram, YouTube, etc.)
   - Set aspect ratio (9:16, 16:9, 1:1)
   - Select language
   - Optional: Add video trimming times

3. **AI Processing**
   - Video uploaded to Supabase Storage
   - Audio extracted and transcribed
   - AI analyzes content
   - Hashtags and title generated
   - SRT subtitles created

4. **Video Enhancement**
   - Subtitles burned into video
   - Video trimmed (if specified)
   - High-quality export

5. **Download & Share**
   - Download processed video
   - Copy title, description, hashtags
   - Ready to post on social media

## 🎨 Design Features

- **Credit System**: Users track usage with credits
- **Daily Free Credits**: 40 credits/month for free users
- **Real-time Progress**: Loading states and progress indicators
- **Responsive Design**: Works on desktop and mobile
- **Dark/Light Mode**: Themed design system

## 🚫 Not Implemented (Yet)

### Automated Social Media Posting
**Why not implemented:**
- Requires TikTok Business API approval (2-4 weeks)
- Requires Instagram Graph API approval (Facebook App Review)
- Complex OAuth implementation needed
- Needs database schema for scheduled posts
- Requires cron job infrastructure
- Webhook handlers for post status

**To implement this:**
1. Apply for TikTok Business API access
2. Apply for Instagram Graph API access
3. Implement OAuth flow for account linking
4. Create scheduled_posts table
5. Set up cron jobs for automated posting
6. Build webhook handlers for status updates

## 📊 Database Schema

### processed_videos table
- `id`: UUID
- `user_id`: UUID
- `original_video_path`: Storage path
- `processed_video_url`: Final video URL
- `title`: AI-generated title
- `description`: AI-generated description
- `niche`: Selected content niche
- `platform`: Target platform
- `aspect_ratio`: Video dimensions
- `duration`: Clip length
- `hashtags`: Array of hashtags
- `srt_subtitles`: SRT subtitle content
- `status`: Processing status
- `created_at`: Timestamp
- `updated_at`: Timestamp

## 🔐 Security

- **Row Level Security (RLS)**: Users can only access their own videos
- **Authenticated Uploads**: Only logged-in users can upload
- **Storage Policies**: Secure file access
- **API Key Protection**: All keys stored as Supabase secrets

## 💡 Pro Tips for Users

- Upload high-quality source material
- Shorter clips (15-60s) perform better on social media
- Use trimming to extract the most engaging moments
- AI subtitles are automatically generated and embedded
- Subtitles increase engagement by 80%
