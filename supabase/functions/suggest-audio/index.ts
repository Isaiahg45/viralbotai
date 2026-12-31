import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Large pool of popular artists to choose from
const artistPool = [
  "Drake", "Bad Bunny", "Taylor Swift", "The Weeknd", "Ed Sheeran", "Ariana Grande",
  "Justin Bieber", "Eminem", "Post Malone", "Rihanna", "Kanye West", "Travis Scott",
  "Coldplay", "Bruno Mars", "Dua Lipa", "J Balvin", "Billie Eilish", "Imagine Dragons",
  "Maroon 5", "Kendrick Lamar", "Juice WRLD", "Future", "BTS", "Lil Wayne", "Doja Cat",
  "Shawn Mendes", "Adele", "Harry Styles", "XXXTENTACION", "SZA", "Nicki Minaj",
  "Calvin Harris", "Lana Del Rey", "David Guetta", "Metro Boomin", "21 Savage",
  "Selena Gomez", "DJ Snake", "Morgan Wallen", "The Chainsmokers", "One Direction",
  "Linkin Park", "Playboi Carti", "Tyga", "Sam Smith", "Karol G", "Halsey",
  "Lil Uzi Vert", "Guns N' Roses", "DaBaby", "Miley Cyrus", "Fleetwood Mac", "ZAYN",
  "Jason Derulo", "A$AP Rocky", "Lady Gaga", "Mac Miller", "Arctic Monkeys",
  "The Kid LAROI", "Young Thug", "Black Eyed Peas", "Michael Jackson", "Frank Ocean",
  "Pitbull", "Olivia Rodrigo", "Avicii", "Sia", "Maluma", "The Neighbourhood",
  "Chris Brown", "Migos", "Daddy Yankee", "The Beatles", "Shakira", "Logic",
  "Pink Floyd", "Bob Marley", "Cardi B", "Rauw Alejandro", "Wiz Khalifa",
  "The Rolling Stones", "50 Cent", "Panic! At The Disco", "Tame Impala", "Queen",
  "Kygo", "Camila Cabello", "Lil Baby", "Marshmello", "Red Hot Chili Peppers",
  "Pop Smoke", "Lil Durk", "Fall Out Boy", "Offset", "J. Cole", "A Boogie Wit da Hoodie",
  "Snoop Dogg", "Cigarettes After Sex", "Foo Fighters", "Becky G", "My Chemical Romance",
  "Green Day", "Tyler, The Creator", "NF", "ROSALÍA", "Bring Me The Horizon",
  "Kings of Leon", "G-Eazy", "The Smiths", "Pearl Jam", "Bon Jovi", "Paramore",
  "Disclosure", "Kodak Black", "Lorde", "Zedd", "Enrique Iglesias", "The 1975",
  "Childish Gambino", "Scorpions", "Alessia Cara", "Earth, Wind & Fire", "Tove Lo",
  "Niall Horan", "Khalid", "Swedish House Mafia", "Lauv", "blink-182", "Three Days Grace",
  "Twenty One Pilots", "Future Islands", "The Cure", "Oasis", "Nelly", "MGMT",
  "Radiohead", "Lil Nas X", "Hozier", "French Montana", "T-Pain", "The Strokes",
  "Jessie J", "Don Toliver", "Glass Animals", "The Lumineers", "Florence + The Machine",
  "Rick Ross", "Alan Walker", "Bastille", "The Killers", "Bebe Rexha", "John Legend",
  "Mac DeMarco", "Major Lazer", "Joji", "Big Sean", "Jaden", "Sufjan Stevens",
  "YoungBoy Never Broke Again", "Kehlani", "Clean Bandit", "Mitski", "Anderson .Paak",
  "Blackbear", "Gucci Mane", "Lil Tecca", "Tate McRae", "Rex Orange County", "N.E.R.D",
  "Denzel Curry", "Ice Cube", "The Offspring", "Alice In Chains", "A Day To Remember",
  "T.I.", "Sean Paul", "JAY-Z", "Trippie Redd", "Sleeping At Last", "Deftones",
  "Kid Cudi", "Lil Peep", "Machine Gun Kelly", "A Tribe Called Quest", "Grimes",
  "Jessie Reyez", "Jhené Aiko", "Big Time Rush", "Clairo", "Cage The Elephant",
  "Fleet Foxes", "Ty Dolla $ign", "Sade", "The Police", "EarthGang", "Roddy Ricch",
  "Sam Fender", "Gorillaz", "Leon Bridges", "Noah Kahan", "James Blake", "Miguel",
  "Stormzy", "Foster The People", "HAIM", "Bryson Tiller", "Troye Sivan", "Jack Harlow",
  "AJR", "Phoebe Bridgers", "Iann Dior", "PARTYNEXTDOOR", "Russ", "The Smashing Pumpkins",
  "Saint Jhn", "Conan Gray", "Smino", "The Cranberries", "Stevie Wonder", "Run The Jewels",
  "Billie Marten", "ZHU", "Pink", "MØ", "The National", "Giveon", "Interpol",
  "Two Door Cinema Club", "Lil Yachty", "Daniel Caesar", "Carly Rae Jepsen", "Charlie Puth",
  "Kacey Musgraves", "H.E.R.", "R.E.M.", "Vance Joy", "Steve Lacy", "Young Dolph",
  "IDLES", "AURORA", "Death Cab for Cutie", "Lenny Kravitz", "Vince Staples",
  "Kali Uchis", "Mura Masa", "The xx", "Blur", "Tyler Childers", "Sheck Wes", "Polo G",
  "JoJo", "Tones And I", "Bad Suns", "Declan McKenna", "James Arthur", "Wet Leg",
  "Snow Patrol", "Big Thief", "Wallows", "Sampha", "Mac Ayres", "Lord Huron",
  "Bishop Briggs", "Rag'n'Bone Man", "JPEGMAFIA", "Dominic Fike", "Soccer Mommy",
  "Dido", "Yung Lean", "LANY", "Nothing But Thieves", "Courtney Barnett", "Jungle",
  "The War On Drugs", "FKA twigs", "Khruangbin", "TV Girl", "Still Woozy"
];

// Popular songs by various artists - diverse selection
const popularSongs = [
  { song: "God's Plan", artist: "Drake", mood: "Hype" },
  { song: "Sicko Mode", artist: "Travis Scott", mood: "Aggressive" },
  { song: "Blinding Lights", artist: "The Weeknd", mood: "Energetic" },
  { song: "Bad Guy", artist: "Billie Eilish", mood: "Edgy" },
  { song: "XO Tour Llif3", artist: "Lil Uzi Vert", mood: "Emotional" },
  { song: "HUMBLE.", artist: "Kendrick Lamar", mood: "Confident" },
  { song: "Lucid Dreams", artist: "Juice WRLD", mood: "Emotional" },
  { song: "Hotline Bling", artist: "Drake", mood: "Chill" },
  { song: "Starboy", artist: "The Weeknd", mood: "Cool" },
  { song: "Shape of You", artist: "Ed Sheeran", mood: "Fun" },
  { song: "Levitating", artist: "Dua Lipa", mood: "Upbeat" },
  { song: "Runaway", artist: "Kanye West", mood: "Emotional" },
  { song: "Money Trees", artist: "Kendrick Lamar", mood: "Focused" },
  { song: "Praise The Lord", artist: "A$AP Rocky", mood: "Hype" },
  { song: "Mask Off", artist: "Future", mood: "Hard" },
  { song: "In My Feelings", artist: "Drake", mood: "Fun" },
  { song: "Goosebumps", artist: "Travis Scott", mood: "Intense" },
  { song: "Rockstar", artist: "Post Malone", mood: "Chill" },
  { song: "Sunflower", artist: "Post Malone", mood: "Feel-Good" },
  { song: "Circles", artist: "Post Malone", mood: "Melancholic" },
  { song: "No Role Modelz", artist: "J. Cole", mood: "Confident" },
  { song: "Industry Baby", artist: "Lil Nas X", mood: "Hype" },
  { song: "Montero", artist: "Lil Nas X", mood: "Bold" },
  { song: "drivers license", artist: "Olivia Rodrigo", mood: "Sad" },
  { song: "good 4 u", artist: "Olivia Rodrigo", mood: "Angry" },
  { song: "Kill Bill", artist: "SZA", mood: "Intense" },
  { song: "Snooze", artist: "SZA", mood: "Chill" },
  { song: "Carnival", artist: "Kanye West", mood: "Energetic" },
  { song: "Feel Good Inc.", artist: "Gorillaz", mood: "Cool" },
  { song: "The Less I Know The Better", artist: "Tame Impala", mood: "Groovy" },
  { song: "Numb", artist: "Linkin Park", mood: "Emotional" },
  { song: "In The End", artist: "Linkin Park", mood: "Nostalgic" },
  { song: "Smells Like Teen Spirit", artist: "Nirvana", mood: "Rebellious" },
  { song: "Tití Me Preguntó", artist: "Bad Bunny", mood: "Party" },
  { song: "Efecto", artist: "Bad Bunny", mood: "Chill" },
  { song: "Dakiti", artist: "Bad Bunny", mood: "Vibe" },
  { song: "Stay", artist: "The Kid LAROI", mood: "Emotional" },
  { song: "Laugh Now Cry Later", artist: "Drake", mood: "Confident" },
  { song: "Knife Talk", artist: "Drake", mood: "Hard" },
  { song: "EARFQUAKE", artist: "Tyler, The Creator", mood: "Smooth" },
  { song: "See You Again", artist: "Tyler, The Creator", mood: "Nostalgic" },
  { song: "Pink + White", artist: "Frank Ocean", mood: "Dreamy" },
  { song: "Ivy", artist: "Frank Ocean", mood: "Melancholic" },
  { song: "Self Care", artist: "Mac Miller", mood: "Reflective" },
  { song: "Dang!", artist: "Mac Miller", mood: "Feel-Good" },
  { song: "Magnolia", artist: "Playboi Carti", mood: "Hard" },
  { song: "Shoota", artist: "Playboi Carti", mood: "Energetic" },
  { song: "wokeuplikethis*", artist: "Playboi Carti", mood: "Hype" },
  { song: "Do I Wanna Know?", artist: "Arctic Monkeys", mood: "Cool" },
  { song: "505", artist: "Arctic Monkeys", mood: "Emotional" },
  { song: "Heather", artist: "Conan Gray", mood: "Sad" },
  { song: "Electric Feel", artist: "MGMT", mood: "Trippy" },
  { song: "Somebody That I Used To Know", artist: "Gotye", mood: "Nostalgic" },
  { song: "Heat Waves", artist: "Glass Animals", mood: "Dreamy" },
  { song: "Slow Dancing in the Dark", artist: "Joji", mood: "Emotional" },
  { song: "Glimpse of Us", artist: "Joji", mood: "Sad" },
  { song: "Die For You", artist: "The Weeknd", mood: "Emotional" },
  { song: "Save Your Tears", artist: "The Weeknd", mood: "Danceable" },
  { song: "Sweater Weather", artist: "The Neighbourhood", mood: "Moody" },
  { song: "Mr. Brightside", artist: "The Killers", mood: "Energetic" },
  { song: "Creep", artist: "Radiohead", mood: "Melancholic" },
  { song: "Paranoid Android", artist: "Radiohead", mood: "Intense" },
  { song: "A Milli", artist: "Lil Wayne", mood: "Hard" },
  { song: "Lollipop", artist: "Lil Wayne", mood: "Fun" },
  { song: "Super Bass", artist: "Nicki Minaj", mood: "Hype" },
  { song: "Starships", artist: "Nicki Minaj", mood: "Party" },
  { song: "WAP", artist: "Cardi B", mood: "Bold" },
  { song: "Bodak Yellow", artist: "Cardi B", mood: "Confident" },
  { song: "Mo Bamba", artist: "Sheck Wes", mood: "Aggressive" },
  { song: "Dior", artist: "Pop Smoke", mood: "Hard" },
  { song: "For The Night", artist: "Pop Smoke", mood: "Smooth" },
  { song: "Astronaut In The Ocean", artist: "Masked Wolf", mood: "Mysterious" },
  { song: "Without Me", artist: "Eminem", mood: "Aggressive" },
  { song: "Lose Yourself", artist: "Eminem", mood: "Motivational" },
  { song: "Flex Like Ouu", artist: "Lil Pump", mood: "Hype" },
  { song: "Roses", artist: "SAINt JHN", mood: "Vibey" },
  { song: "After Hours", artist: "The Weeknd", mood: "Dark" },
  { song: "Call Me Maybe", artist: "Carly Rae Jepsen", mood: "Fun" },
  { song: "We Don't Talk About Bruno", artist: "Encanto", mood: "Catchy" },
  { song: "Peaches", artist: "Justin Bieber", mood: "Chill" },
  { song: "Yonaguni", artist: "Bad Bunny", mood: "Smooth" },
  { song: "telepatía", artist: "Kali Uchis", mood: "Dreamy" },
  { song: "Best Friend", artist: "Doja Cat", mood: "Fun" },
  { song: "Kiss Me More", artist: "Doja Cat", mood: "Flirty" },
  { song: "Woman", artist: "Doja Cat", mood: "Confident" },
  { song: "Vegas", artist: "Doja Cat", mood: "Edgy" },
  { song: "First Class", artist: "Jack Harlow", mood: "Smooth" },
  { song: "WHATS POPPIN", artist: "Jack Harlow", mood: "Hype" },
  { song: "HOT SHOWER", artist: "Chance the Rapper", mood: "Fun" },
  { song: "Revenge", artist: "XXXTENTACION", mood: "Emotional" },
  { song: "SAD!", artist: "XXXTENTACION", mood: "Melancholic" },
  { song: "Jocelyn Flores", artist: "XXXTENTACION", mood: "Sad" },
  { song: "Star Shopping", artist: "Lil Peep", mood: "Emotional" },
  { song: "Falling Down", artist: "Lil Peep", mood: "Sad" },
  { song: "Mood", artist: "24kGoldn", mood: "Vibey" },
  { song: "Ransom", artist: "Lil Tecca", mood: "Hard" },
  { song: "Lottery", artist: "K CAMP", mood: "Dance" },
  { song: "Supalonely", artist: "BENEE", mood: "Quirky" },
  { song: "Savage Love", artist: "Jawsh 685", mood: "Catchy" },
  { song: "Riptide", artist: "Vance Joy", mood: "Feel-Good" },
  { song: "Sunroof", artist: "Nicky Youre", mood: "Happy" },
  { song: "About Damn Time", artist: "Lizzo", mood: "Hype" },
  { song: "Running Up That Hill", artist: "Kate Bush", mood: "Dramatic" },
  { song: "As It Was", artist: "Harry Styles", mood: "Bittersweet" },
  { song: "Watermelon Sugar", artist: "Harry Styles", mood: "Summer" },
  { song: "Late Night Talking", artist: "Harry Styles", mood: "Romantic" },
  { song: "Anti-Hero", artist: "Taylor Swift", mood: "Relatable" },
  { song: "Shake It Off", artist: "Taylor Swift", mood: "Fun" },
  { song: "Blank Space", artist: "Taylor Swift", mood: "Dramatic" },
  { song: "Cruel Summer", artist: "Taylor Swift", mood: "Nostalgic" },
  { song: "All Too Well", artist: "Taylor Swift", mood: "Emotional" },
  { song: "Believer", artist: "Imagine Dragons", mood: "Powerful" },
  { song: "Radioactive", artist: "Imagine Dragons", mood: "Epic" },
  { song: "Thunder", artist: "Imagine Dragons", mood: "Triumphant" },
  { song: "Demons", artist: "Imagine Dragons", mood: "Emotional" },
  { song: "Pompeii", artist: "Bastille", mood: "Anthemic" },
  { song: "Happier", artist: "Bastille", mood: "Bittersweet" },
  { song: "Youth", artist: "Troye Sivan", mood: "Nostalgic" },
  { song: "Stressed Out", artist: "Twenty One Pilots", mood: "Relatable" },
  { song: "Heathens", artist: "Twenty One Pilots", mood: "Dark" },
  { song: "Ride", artist: "Twenty One Pilots", mood: "Uplifting" },
  { song: "Pumped Up Kicks", artist: "Foster The People", mood: "Catchy" },
  { song: "Take On Me", artist: "a-ha", mood: "Retro" },
  { song: "Sweet Dreams", artist: "Eurythmics", mood: "Mysterious" },
  { song: "Don't Start Now", artist: "Dua Lipa", mood: "Danceable" },
  { song: "Physical", artist: "Dua Lipa", mood: "Energetic" },
  { song: "New Rules", artist: "Dua Lipa", mood: "Empowering" },
  { song: "Cold Heart", artist: "Elton John & Dua Lipa", mood: "Nostalgic" },
  { song: "Uptown Funk", artist: "Bruno Mars", mood: "Fun" },
  { song: "24K Magic", artist: "Bruno Mars", mood: "Party" },
  { song: "That's What I Like", artist: "Bruno Mars", mood: "Smooth" },
  { song: "APT.", artist: "ROSÉ & Bruno Mars", mood: "Catchy" },
  { song: "On The Floor", artist: "IceJJFish", mood: "Meme" },
  { song: "Ocean Eyes", artist: "Billie Eilish", mood: "Dreamy" },
  { song: "Lovely", artist: "Billie Eilish", mood: "Sad" },
  { song: "Therefore I Am", artist: "Billie Eilish", mood: "Confident" },
  { song: "Bury A Friend", artist: "Billie Eilish", mood: "Dark" }
];

// Trending TikTok sounds
const trendingSounds = [
  { song: "SYBAU", artist: "babytron", mood: "Funny" },
  { song: "Running Off", artist: "Masicka", mood: "Hype" },
  { song: "Murder In My Mind", artist: "Kordhell", mood: "Aggressive" },
  { song: "SHADOW LADY", artist: "Portwave", mood: "Intense" },
  { song: "Warning", artist: "MC Orsen", mood: "Hard" },
  { song: "Sahara", artist: "Hensonn", mood: "Phonk" },
  { song: "Jerk It Out", artist: "Caesars", mood: "Fun" },
  { song: "Pieces", artist: "Declan McKenna", mood: "Vibey" },
  { song: "GOOD LUCK, BABE!", artist: "Chappell Roan", mood: "Pop" },
  { song: "Espresso", artist: "Sabrina Carpenter", mood: "Catchy" },
  { song: "360", artist: "Charli XCX", mood: "Brat" },
  { song: "Apple", artist: "Charli XCX", mood: "Dance" },
  { song: "Please Please Please", artist: "Sabrina Carpenter", mood: "Fun" },
  { song: "Beautiful Things", artist: "Benson Boone", mood: "Emotional" },
  { song: "Not Like Us", artist: "Kendrick Lamar", mood: "Hard" },
  { song: "Like That", artist: "Future & Metro Boomin", mood: "Aggressive" },
  { song: "Million Dollar Baby", artist: "Tommy Richman", mood: "Smooth" },
  { song: "I Love You, I Hate You", artist: "Little Simz", mood: "Emotional" },
  { song: "Die With A Smile", artist: "Lady Gaga & Bruno Mars", mood: "Romantic" }
];

function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getRandomSongs(count: number): string[] {
  const allSongs = [...popularSongs, ...trendingSounds];
  const shuffled = shuffle(allSongs);
  return shuffled.slice(0, count).map(s => `${s.song} - ${s.artist}`);
}

function getRandomArtists(count: number): string[] {
  return shuffle(artistPool).slice(0, count);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { niche, title, description, transcription } = await req.json();

    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    console.log('Generating audio suggestions for:', { niche, title });

    // Get random sample of songs and artists for this request
    const sampleSongs = getRandomSongs(15);
    const sampleArtists = getRandomArtists(20);

    const systemPrompt = `You are an expert music supervisor for viral TikTok, Instagram Reels, and YouTube Shorts content. Your job is to suggest SPECIFIC songs and trending sounds that would make videos go viral.

CRITICAL: You must suggest DIVERSE songs from DIFFERENT artists each time. NEVER suggest the same song twice in a response.

Choose from these example songs and artists, but feel free to suggest OTHER popular songs by these or similar artists:
Example songs: ${sampleSongs.join(', ')}
Featured artists pool: ${sampleArtists.join(', ')}

Your suggestions should include:
1. Currently trending TikTok sounds
2. Classic viral songs that work well for the content type
3. Popular songs from the featured artists
4. Genre-appropriate tracks (phonk for edgy, pop for fun, rap for confident, etc.)

Be specific with song names and artists. VARY your suggestions based on the content.`;

    const userPrompt = `Generate audio suggestions for this video:

Niche: ${niche || 'General'}
Title: ${title || 'Untitled video'}
Description: ${description || 'No description provided'}
${transcription ? `Content/Transcription: ${transcription.substring(0, 500)}...` : ''}

Provide 3-4 DIFFERENT song recommendations from DIFFERENT artists. Format your response as JSON with this structure:
{
  "suggestions": [
    {
      "style": "Song Name - Artist Name",
      "description": "Brief note about the song",
      "reason": "Why this specific song works for this video",
      "mood": "Primary mood"
    }
  ]
}

IMPORTANT: Each suggestion MUST be a different song from a different artist. DO NOT repeat artists.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 1.0, // Higher temperature for more randomness
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'API credits exhausted. Please add credits.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    // Parse the JSON from the response
    let suggestions;
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        suggestions = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', content);
      // Fallback suggestions based on niche
      suggestions = {
        suggestions: getDefaultSuggestions(niche)
      };
    }

    console.log('Generated suggestions:', suggestions);

    return new Response(JSON.stringify(suggestions), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error generating audio suggestions:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to generate audio suggestions',
      suggestions: getDefaultSuggestions('general')
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function getDefaultSuggestions(niche: string) {
  // Get random songs for fallback
  const allSongs = [...popularSongs, ...trendingSounds];
  const shuffled = shuffle(allSongs);
  const selected = shuffled.slice(0, 3);
  
  return selected.map(s => ({
    style: `${s.song} - ${s.artist}`,
    description: `Popular ${s.mood.toLowerCase()} track`,
    reason: `Great for ${niche || 'general'} content with ${s.mood.toLowerCase()} vibes`,
    mood: s.mood
  }));
}
