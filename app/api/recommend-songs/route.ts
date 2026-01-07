import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/db';
import type { RecommendedSong, Song } from '@/lib/types';

// Common stop words to ignore in matching
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
  'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare', 'ought',
  'used', 'it', 'its', 'this', 'that', 'these', 'those', 'i', 'you', 'he',
  'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your',
  'his', 'our', 'their', 'mine', 'yours', 'hers', 'ours', 'theirs',
  'what', 'which', 'who', 'whom', 'whose', 'when', 'where', 'why', 'how',
  'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
  'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too',
  'very', 'just', 'also', 'now', 'here', 'there', 'then', 'once', 'like',
  'get', 'got', 'im', 'ive', 'dont', 'cant', 'wont', 'gonna', 'gotta',
]);

/**
 * Tokenize text into meaningful words
 */
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ') // Remove punctuation
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

/**
 * Calculate relevance score between thought and song
 * 
 * TODO: Replace this naive keyword matching with a more sophisticated approach:
 * - Use embeddings (OpenAI, Cohere, etc.) for semantic similarity
 * - Implement poetry-style analysis (rhyme schemes, meter, themes)
 * - Train on successful thought-song pairings
 * - Consider mood/emotion matching
 */
function calculateRelevance(
  thoughtWords: Set<string>,
  song: Song
): { score: number; matchedWords: string[] } {
  const songText = [
    song.title,
    song.note || '',
    ...(song.tags || []),
    song.mood || '',
  ].join(' ');
  
  const songWords = new Set(tokenize(songText));
  
  // Find overlapping keywords
  const matchedWords: string[] = [];
  for (const word of thoughtWords) {
    if (songWords.has(word)) {
      matchedWords.push(word);
    }
  }
  
  // Score based on number of matches relative to song text length
  // This helps shorter, more focused songs get fair scores
  const baseScore = matchedWords.length;
  const normalizedScore = songWords.size > 0 
    ? baseScore + (baseScore / songWords.size) * 2 
    : baseScore;
  
  return { score: normalizedScore, matchedWords };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { thoughtText } = body;
    
    if (!thoughtText || typeof thoughtText !== 'string') {
      return NextResponse.json(
        { error: 'thoughtText is required' },
        { status: 400 }
      );
    }
    
    const supabase = createServerClient();
    
    // Fetch all songs
    const { data: songs, error } = await supabase
      .from('songs')
      .select('*')
      .order('updated_at', { ascending: false });
    
    if (error) {
      throw new Error(error.message);
    }
    
    if (!songs || songs.length === 0) {
      return NextResponse.json({ songs: [] });
    }
    
    // Tokenize thought text
    const thoughtWords = new Set(tokenize(thoughtText));
    
    if (thoughtWords.size === 0) {
      // No meaningful words to match
      return NextResponse.json({ songs: [] });
    }
    
    // Calculate relevance for each song
    const scoredSongs: RecommendedSong[] = songs
      .map((song: Song) => {
        const { score, matchedWords } = calculateRelevance(thoughtWords, song);
        
        // Generate reason string
        let reason = '';
        if (matchedWords.length > 0) {
          reason = `Shares keywords: ${matchedWords.slice(0, 5).join(', ')}`;
          if (matchedWords.length > 5) {
            reason += ` (+${matchedWords.length - 5} more)`;
          }
        }
        
        return {
          id: song.id,
          title: song.title,
          reason,
          score,
        };
      })
      .filter((s: RecommendedSong) => s.score > 0) // Only include songs with matches
      .sort((a: RecommendedSong, b: RecommendedSong) => b.score - a.score) // Sort by score descending
      .slice(0, 5); // Top 5 matches
    
    return NextResponse.json({ songs: scoredSongs });
  } catch (error) {
    console.error('Recommend songs error:', error);
    return NextResponse.json(
      { error: 'Failed to get recommendations' },
      { status: 500 }
    );
  }
}

