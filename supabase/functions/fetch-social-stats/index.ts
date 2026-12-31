import { requireUser, statusOf } from "../_shared/auth.ts";
const _corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: _corsHeaders });
  }

  try {
    await requireUser(req);
    const { platform, username } = await req.json();

    if (!platform || !username) {
      return new Response(
        JSON.stringify({ error: 'platform and username are required' }),
        { status: 400, headers: { ..._corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const cleanUsername = String(username).replace(/^@/, '').trim();
    if (!/^[\w.-]{1,60}$/.test(cleanUsername)) {
      return new Response(
        JSON.stringify({ error: 'Invalid username' }),
        { status: 400, headers: { ..._corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (platform === 'tiktok') {
      const stats = await fetchTikTokStats(cleanUsername);
      return new Response(
        JSON.stringify({ success: true, data: stats }),
        { headers: { ..._corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (platform === 'instagram') {
      const stats = await fetchInstagramStats(cleanUsername);
      return new Response(
        JSON.stringify({ success: true, data: stats }),
        { headers: { ..._corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (platform === 'youtube') {
      const stats = await fetchYouTubeStats(cleanUsername);
      return new Response(
        JSON.stringify({ success: true, data: stats }),
        { headers: { ..._corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Unsupported platform' }),
      { status: 400, headers: { ..._corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error fetching social stats:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to fetch stats' }),
      { status: statusOf(error), headers: { ..._corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function fetchTikTokStats(username: string): Promise<{ followers: number; following: number; likes: number; posts: number }> {
  const url = `https://www.tiktok.com/@${username}`;
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!response.ok) {
    throw new Error(`TikTok returned status ${response.status}`);
  }

  const html = await response.text();

  // Strategy 1: Parse __UNIVERSAL_DATA_FOR_REHYDRATION__ JSON
  const rehydrationMatch = html.match(/<script\s+id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (rehydrationMatch) {
    try {
      const data = JSON.parse(rehydrationMatch[1]);
      const defaultScope = data?.__DEFAULT_SCOPE__;
      const userDetail = defaultScope?.['webapp.user-detail'];
      const userInfo = userDetail?.userInfo;
      const stats = userInfo?.stats;
      
      if (stats) {
        return {
          followers: stats.followerCount || 0,
          following: stats.followingCount || 0,
          likes: stats.heartCount || stats.heart || 0,
          posts: stats.videoCount || 0,
        };
      }
    } catch (e) {
      console.warn('Failed to parse rehydration data:', e);
    }
  }

  // Strategy 2: Regex fallback
  const followerMatch = html.match(/"followerCount"\s*:\s*(\d+)/);
  const followingMatch = html.match(/"followingCount"\s*:\s*(\d+)/);
  const heartMatch = html.match(/"heartCount"\s*:\s*(\d+)/) || html.match(/"heart"\s*:\s*(\d+)/);
  const videoMatch = html.match(/"videoCount"\s*:\s*(\d+)/);

  return {
    followers: followerMatch ? parseInt(followerMatch[1]) : 0,
    following: followingMatch ? parseInt(followingMatch[1]) : 0,
    likes: heartMatch ? parseInt(heartMatch[1]) : 0,
    posts: videoMatch ? parseInt(videoMatch[1]) : 0,
  };
}

async function fetchInstagramStats(username: string): Promise<{ followers: number; following: number; likes: number; posts: number }> {
  const url = `https://www.instagram.com/${username}/`;
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Sec-Fetch-Mode': 'navigate',
      },
      redirect: 'follow',
    });

    if (!response.ok) {
      console.warn(`Instagram returned status ${response.status}`);
      return { followers: 0, following: 0, likes: 0, posts: 0 };
    }

    const html = await response.text();

    const metaMatch = html.match(/<meta[^>]*content="([\d,.KMBkmb]+)\s+Followers?,\s*([\d,.KMBkmb]+)\s+Following,\s*([\d,.KMBkmb]+)\s+Posts?/i);
    if (metaMatch) {
      return {
        followers: parseCount(metaMatch[1]),
        following: parseCount(metaMatch[2]),
        likes: 0,
        posts: parseCount(metaMatch[3]),
      };
    }

    const followerMatch = html.match(/"edge_followed_by"\s*:\s*\{\s*"count"\s*:\s*(\d+)/);
    const followingMatch = html.match(/"edge_follow"\s*:\s*\{\s*"count"\s*:\s*(\d+)/);
    const postsMatch = html.match(/"edge_owner_to_timeline_media"\s*:\s*\{\s*"count"\s*:\s*(\d+)/);

    if (followerMatch || followingMatch || postsMatch) {
      return {
        followers: followerMatch ? parseInt(followerMatch[1]) : 0,
        following: followingMatch ? parseInt(followingMatch[1]) : 0,
        likes: 0,
        posts: postsMatch ? parseInt(postsMatch[1]) : 0,
      };
    }

    console.warn('Could not extract Instagram stats for:', username);
    return { followers: 0, following: 0, likes: 0, posts: 0 };
  } catch (e) {
    console.error('Instagram fetch error:', e);
    return { followers: 0, following: 0, likes: 0, posts: 0 };
  }
}

async function fetchYouTubeStats(handle: string): Promise<{ followers: number; following: number; likes: number; posts: number }> {
  const url = `https://www.youtube.com/@${handle}`;
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!response.ok) {
    throw new Error(`YouTube returned status ${response.status}`);
  }

  const html = await response.text();

  let subscribers = 0;
  let videos = 0;

  // Strategy 1: Large channels — subscriberCountText with accessibility label
  const subLabelMatch = html.match(/"subscriberCountText".*?"label"\s*:\s*"([^"]+)"/);
  if (subLabelMatch) {
    subscribers = parseYouTubeCount(subLabelMatch[1]);
  }

  // Strategy 2: Small channels — "content":"21 subscribers" in pageHeaderRenderer
  if (!subscribers) {
    const contentSubMatch = html.match(/"content"\s*:\s*"(\d[\d,.]*\s*(?:K|M|B)?\s*subscribers?)"/i);
    if (contentSubMatch) {
      subscribers = parseYouTubeCount(contentSubMatch[1]);
    }
  }

  // Strategy 3: simpleText fallback
  if (!subscribers) {
    const simpleMatch = html.match(/"subscriberCountText"\s*:\s*\{[^}]*"simpleText"\s*:\s*"([^"]+)"/);
    if (simpleMatch) subscribers = parseYouTubeCount(simpleMatch[1]);
  }

  // Video count: large channels use videoCountText runs
  const videoCountMatch = html.match(/"videoCountText"\s*:\s*\{"runs"\s*:\s*\[\s*\{"text"\s*:\s*"([\d,]+)"\}/);
  if (videoCountMatch) {
    videos = parseInt(videoCountMatch[1].replace(/,/g, ''), 10);
  }

  // Video count fallback: small channels — "content":"9 videos"
  if (!videos) {
    const contentVidMatch = html.match(/"content"\s*:\s*"([\d,]+)\s*videos?"/i);
    if (contentVidMatch) {
      videos = parseInt(contentVidMatch[1].replace(/,/g, ''), 10);
    }
  }

  return {
    followers: subscribers,
    following: 0,
    likes: 0,
    posts: videos,
  };
}

function parseYouTubeCount(text: string): number {
  if (!text) return 0;
  text = text.trim().replace(/,/g, '');
  
  // Handle "1.23M subscribers" or "456K subscribers"
  const match = text.match(/([\d.]+)\s*(K|M|B)?/i);
  if (!match) return 0;
  
  const num = parseFloat(match[1]);
  const suffix = (match[2] || '').toUpperCase();
  
  if (suffix === 'K') return Math.round(num * 1000);
  if (suffix === 'M') return Math.round(num * 1000000);
  if (suffix === 'B') return Math.round(num * 1000000000);
  return Math.round(num);
}

function parseCount(text: string): number {
  if (!text) return 0;
  text = text.trim().replace(/,/g, '').toUpperCase();
  if (text.endsWith('K')) return Math.round(parseFloat(text) * 1000);
  if (text.endsWith('M')) return Math.round(parseFloat(text) * 1000000);
  if (text.endsWith('B')) return Math.round(parseFloat(text) * 1000000000);
  return parseInt(text, 10) || 0;
}
