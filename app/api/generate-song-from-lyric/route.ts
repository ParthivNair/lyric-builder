import { NextRequest, NextResponse } from 'next/server';

/**
 * Generate Song Metadata from Lyric API
 * 
 * Takes a lyric and generates appropriate song title and metadata.
 * 
 * TODO: Replace with AI (GPT-4/Claude) for better title generation:
 * - Semantic understanding of themes
 * - Creative title suggestions
 * - Mood/tempo detection from lyric content
 */

interface GeneratedMetadata {
  title: string;
  mood: string;
  tempo: string;
  tags: string[];
  note: string;
}

// Common mood keywords and their associated moods
const MOOD_KEYWORDS: Record<string, string[]> = {
  aggressive: ['hate', 'kill', 'destroy', 'war', 'fight', 'enemy', 'burn', 'rage'],
  melancholic: ['sad', 'cry', 'tears', 'lost', 'miss', 'alone', 'pain', 'hurt', 'broken'],
  confident: ['king', 'boss', 'top', 'best', 'win', 'rich', 'money', 'flex', 'drip'],
  reflective: ['remember', 'back', 'time', 'used to', 'wonder', 'think', 'life', 'days'],
  romantic: ['love', 'heart', 'baby', 'girl', 'boy', 'kiss', 'hold', 'forever'],
  motivational: ['grind', 'hustle', 'dream', 'rise', 'make it', 'never', 'give up', 'believe'],
  dark: ['night', 'shadow', 'devil', 'demon', 'death', 'grave', 'blood', 'dark'],
  playful: ['party', 'fun', 'dance', 'vibe', 'chill', 'good', 'yeah', 'aye'],
};

// Tempo indicators
const TEMPO_KEYWORDS: Record<string, string[]> = {
  slow: ['slow', 'wait', 'patience', 'easy', 'chill', 'relax', 'smooth'],
  medium: ['walk', 'move', 'flow', 'ride', 'cruise', 'steady'],
  fast: ['run', 'quick', 'fast', 'rush', 'speed', 'rapid', 'go'],
  hard: ['bang', 'hit', 'knock', 'punch', 'smash', 'crash', 'boom'],
};

// Common theme tags
const THEME_KEYWORDS: Record<string, string[]> = {
  money: ['money', 'cash', 'rich', 'bank', 'stack', 'bread', 'paid', 'bands'],
  loyalty: ['loyal', 'real', 'trust', 'ride', 'day one', 'solid', 'true'],
  betrayal: ['snake', 'fake', 'betray', 'stab', 'switch', 'two-face', 'liar'],
  success: ['win', 'top', 'made it', 'success', 'goal', 'achieve', 'champion'],
  struggle: ['struggle', 'hard', 'tough', 'grind', 'hustle', 'come up', 'bottom'],
  love: ['love', 'heart', 'feel', 'want', 'need', 'yours', 'mine'],
  street: ['street', 'block', 'hood', 'trap', 'corner', 'city', 'gang'],
  flex: ['flex', 'drip', 'ice', 'chain', 'watch', 'car', 'designer', 'fresh'],
};

/**
 * Extract key nouns and verbs for title generation
 */
function extractKeywords(text: string): string[] {
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/).map(w => w.replace(/[^a-z]/g, '')).filter(w => w.length > 2);
  
  // Remove common stop words
  const stopWords = ['the', 'and', 'but', 'for', 'with', 'that', 'this', 'from', 'was', 'are', 'been', 'have', 'had', 'its', 'you', 'your', 'they', 'their', 'when', 'where', 'what', 'who', 'how', 'why'];
  
  return words.filter(w => !stopWords.includes(w));
}

/**
 * Generate a creative title from the lyric
 */
function generateTitle(text: string): string {
  const keywords = extractKeywords(text);
  const lower = text.toLowerCase();
  
  // Strategy 1: Look for strong phrases
  const strongPhrases = [
    /started from the (\w+)/i,
    /(\w+) in my (\w+)/i,
    /never (\w+)/i,
    /all i (\w+)/i,
    /(\w+) talk/i,
    /(\w+) mode/i,
    /the (\w+) life/i,
  ];
  
  for (const pattern of strongPhrases) {
    const match = text.match(pattern);
    if (match) {
      return match[0].split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    }
  }
  
  // Strategy 2: Find the most impactful words
  const impactWords = ['king', 'queen', 'crown', 'throne', 'money', 'dreams', 'night', 'fire', 'ice', 'cold', 'hot', 'real', 'fake', 'love', 'hate', 'life', 'death', 'soul', 'heart', 'mind', 'grind', 'shine', 'time'];
  
  for (const word of impactWords) {
    if (lower.includes(word)) {
      // Find context around the word
      const idx = lower.indexOf(word);
      const before = lower.slice(Math.max(0, idx - 15), idx).trim().split(' ').pop() || '';
      
      if (before && before.length > 2) {
        return `${before.charAt(0).toUpperCase() + before.slice(1)} ${word.charAt(0).toUpperCase() + word.slice(1)}`;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    }
  }
  
  // Strategy 3: Use first few meaningful words
  const meaningfulWords = keywords.slice(0, 3);
  if (meaningfulWords.length >= 2) {
    return meaningfulWords.slice(0, 2).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }
  
  // Fallback: Use a timestamp-based name
  return `Untitled ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

/**
 * Detect mood from lyric content
 */
function detectMood(text: string): string {
  const lower = text.toLowerCase();
  let bestMood = 'neutral';
  let bestScore = 0;
  
  for (const [mood, keywords] of Object.entries(MOOD_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMood = mood;
    }
  }
  
  return bestMood;
}

/**
 * Detect tempo from lyric content
 */
function detectTempo(text: string): string {
  const lower = text.toLowerCase();
  let bestTempo = 'medium';
  let bestScore = 0;
  
  for (const [tempo, keywords] of Object.entries(TEMPO_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTempo = tempo;
    }
  }
  
  return bestTempo;
}

/**
 * Extract theme tags from lyric
 */
function extractTags(text: string): string[] {
  const lower = text.toLowerCase();
  const tags: string[] = [];
  
  for (const [tag, keywords] of Object.entries(THEME_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        if (!tags.includes(tag)) {
          tags.push(tag);
        }
        break;
      }
    }
  }
  
  return tags.slice(0, 5); // Max 5 tags
}

/**
 * Generate a note/description for the song
 */
function generateNote(text: string, mood: string, tags: string[]): string {
  const tagStr = tags.length > 0 ? `Themes: ${tags.join(', ')}. ` : '';
  const moodStr = mood !== 'neutral' ? `${mood.charAt(0).toUpperCase() + mood.slice(1)} energy. ` : '';
  
  // Extract a snippet
  const snippet = text.length > 100 ? text.slice(0, 100) + '...' : text;
  
  return `${moodStr}${tagStr}Started from: "${snippet}"`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { lyricText } = body;
    
    if (!lyricText || typeof lyricText !== 'string') {
      return NextResponse.json(
        { error: 'lyricText is required' },
        { status: 400 }
      );
    }
    
    const title = generateTitle(lyricText);
    const mood = detectMood(lyricText);
    const tempo = detectTempo(lyricText);
    const tags = extractTags(lyricText);
    const note = generateNote(lyricText, mood, tags);
    
    const metadata: GeneratedMetadata = {
      title,
      mood,
      tempo,
      tags,
      note,
    };
    
    return NextResponse.json(metadata);
  } catch (error) {
    console.error('Generate song metadata error:', error);
    return NextResponse.json(
      { error: 'Failed to generate metadata' },
      { status: 500 }
    );
  }
}

