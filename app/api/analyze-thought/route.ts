import { NextRequest, NextResponse } from 'next/server';

/**
 * Thought Analysis API
 * 
 * Analyzes text to determine if it's a "motive" (conceptual idea) or "lyrics" (poetic content)
 * and detects poetry devices.
 * 
 * TODO: Replace rule-based detection with AI/ML model for better accuracy:
 * - Use GPT-4 or Claude for semantic understanding
 * - Train a classifier on labeled rap lyrics vs concepts
 * - Use phonetic analysis libraries for better rhyme detection
 * - Implement syllable counting for meter analysis
 */

interface AnalysisResult {
  category: 'motive' | 'lyrics';
  confidence: number;
  poetry_devices: string[];
  analysis: {
    hasRhyme: boolean;
    hasAlliteration: boolean;
    hasAssonance: boolean;
    hasMetaphor: boolean;
    hasLineStructure: boolean;
    rhymeDetails?: string;
    deviceDetails: Record<string, string[]>;
  };
}

// Common rhyme endings (simplified - a real implementation would use phonetic analysis)
const RHYME_PATTERNS = [
  /(\w+ight)\b/gi,  // night, right, fight, sight
  /(\w+ay)\b/gi,    // way, day, say, play
  /(\w+ow)\b/gi,    // know, flow, show, go
  /(\w+ame)\b/gi,   // game, fame, name, same
  /(\w+ine)\b/gi,   // time, rhyme, crime, mine
  /(\w+eal)\b/gi,   // real, deal, feel, steal
  /(\w+oney)\b/gi,  // money, honey, funny
  /(\w+ove)\b/gi,   // love, above, shove
  /(\w+ate)\b/gi,   // hate, fate, great, late
  /(\w+ack)\b/gi,   // back, track, stack, crack
  /(\w+eep)\b/gi,   // deep, keep, sleep, creep
  /(\w+ound)\b/gi,  // sound, ground, round, found
  /(\w+ick)\b/gi,   // sick, quick, trick, stick
  /(\w+ash)\b/gi,   // cash, flash, trash, stash
];

// Words that indicate conceptual/motive content - these are STRONG signals
const MOTIVE_INDICATORS = [
  // Planning/concept language
  'a song about', 'song about', 'track about', 'verse about', 'hook about',
  'theme of', 'themes of', 'concept of', 'the concept',
  'idea for', 'idea about', 'should explore',
  // Descriptive language
  'could be about', 'should be about', 'want to write',
  'vibe:', 'mood:', 'feeling:', 'energy:',
  // Meta-discussion
  'the message', 'represents', 'symbolizes', 'explores',
  'coming from', 'building', 'grinding through',
  // Song structure planning  
  'for the chorus', 'for the verse', 'bridge could',
  // Emotional descriptors (without being the emotion)
  'fake friends', 'real ones', 'doubted', 'haters',
];

// Strong motive phrases - if these appear, it's very likely a motive
const STRONG_MOTIVE_PHRASES = [
  'a song about',
  'theme of',
  'themes of', 
  'concept:',
  'idea:',
  'want to write about',
  'could explore',
];

// Words/patterns that indicate lyrical content
const LYRIC_INDICATORS = [
  'i\'m', 'i am', 'we', 'they', 'you',
  'ain\'t', 'gonna', 'gotta', 'wanna', 'tryna',
  'yeah', 'uh', 'ay', 'oh',
];

// Metaphor indicator words
const METAPHOR_INDICATORS = [
  'like', 'as if', 'metaphor', 'comparing',
  'is a', 'are the', 'was a', 'were the',
];

/**
 * Get the last word of each line/phrase
 */
function getLineEndings(text: string): string[] {
  // Split by line breaks, slashes, or periods
  const lines = text.split(/[\/\n\r.!?]+/).filter(l => l.trim());
  return lines.map(line => {
    const words = line.trim().split(/\s+/);
    return words[words.length - 1]?.toLowerCase().replace(/[^a-z]/g, '') || '';
  }).filter(w => w.length > 0);
}

/**
 * Check if two words rhyme (simplified check)
 */
function wordsRhyme(word1: string, word2: string): boolean {
  if (word1 === word2) return false;
  if (word1.length < 2 || word2.length < 2) return false;
  
  // Check last 2-3 characters
  const ending2 = word1.slice(-2);
  const ending3 = word1.slice(-3);
  
  return word2.endsWith(ending2) || word2.endsWith(ending3) ||
         word1.endsWith(word2.slice(-2)) || word1.endsWith(word2.slice(-3));
}

/**
 * Detect rhyme schemes in text
 */
function detectRhymes(text: string): { hasRhyme: boolean; details: string; rhymingWords: string[] } {
  const endings = getLineEndings(text);
  const rhymingWords: string[] = [];
  
  // Check for end rhymes between lines
  for (let i = 0; i < endings.length; i++) {
    for (let j = i + 1; j < endings.length; j++) {
      if (wordsRhyme(endings[i], endings[j])) {
        if (!rhymingWords.includes(endings[i])) rhymingWords.push(endings[i]);
        if (!rhymingWords.includes(endings[j])) rhymingWords.push(endings[j]);
      }
    }
  }
  
  // Check for internal rhymes (words within the same line)
  const words = text.toLowerCase().split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 2; j < Math.min(i + 8, words.length); j++) {
      const w1 = words[i].replace(/[^a-z]/g, '');
      const w2 = words[j].replace(/[^a-z]/g, '');
      if (wordsRhyme(w1, w2) && !rhymingWords.includes(w1)) {
        rhymingWords.push(w1);
        if (!rhymingWords.includes(w2)) rhymingWords.push(w2);
      }
    }
  }
  
  const hasRhyme = rhymingWords.length >= 2;
  const details = hasRhyme ? `Rhyming: ${rhymingWords.slice(0, 4).join(', ')}` : '';
  
  return { hasRhyme, details, rhymingWords };
}

/**
 * Detect alliteration (repeated initial consonants)
 */
function detectAlliteration(text: string): { has: boolean; examples: string[] } {
  const words = text.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z]/g, '')).filter(w => w.length > 0);
  const examples: string[] = [];
  
  // Look for consecutive words starting with same consonant
  const consonants = 'bcdfghjklmnpqrstvwxyz';
  
  for (let i = 0; i < words.length - 1; i++) {
    const char1 = words[i][0];
    const char2 = words[i + 1][0];
    
    if (consonants.includes(char1) && char1 === char2) {
      const pair = `${words[i]} ${words[i + 1]}`;
      if (!examples.includes(pair)) {
        examples.push(pair);
      }
    }
  }
  
  return { has: examples.length > 0, examples: examples.slice(0, 3) };
}

/**
 * Detect assonance (repeated vowel sounds)
 */
function detectAssonance(text: string): { has: boolean; examples: string[] } {
  const words = text.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z]/g, '')).filter(w => w.length > 1);
  const examples: string[] = [];
  
  // Extract main vowel pattern from each word
  const getVowelPattern = (word: string) => word.replace(/[^aeiou]/g, '');
  
  for (let i = 0; i < words.length - 1; i++) {
    const pattern1 = getVowelPattern(words[i]);
    const pattern2 = getVowelPattern(words[i + 1]);
    
    if (pattern1.length >= 2 && pattern1 === pattern2) {
      const pair = `${words[i]} ${words[i + 1]}`;
      if (!examples.includes(pair)) {
        examples.push(pair);
      }
    }
  }
  
  return { has: examples.length > 0, examples: examples.slice(0, 3) };
}

/**
 * Detect metaphor usage
 */
function detectMetaphor(text: string): { has: boolean; examples: string[] } {
  const lower = text.toLowerCase();
  const examples: string[] = [];
  
  // Look for simile patterns "like a [noun]" or "like [noun]"
  const similePattern = /like\s+(?:a\s+)?(\w+)/gi;
  let match;
  while ((match = similePattern.exec(lower)) !== null) {
    examples.push(`like ${match[1]}`);
  }
  
  // Look for "is a [noun]" metaphor patterns
  const metaphorPattern = /(?:i\'?m|you\'?re|it\'?s|he\'?s|she\'?s)\s+(?:a\s+)?(\w+)/gi;
  while ((match = metaphorPattern.exec(lower)) !== null) {
    if (!['the', 'a', 'an', 'gonna', 'going', 'trying'].includes(match[1])) {
      examples.push(match[0]);
    }
  }
  
  return { has: examples.length > 0, examples: examples.slice(0, 3) };
}

/**
 * Check if text has verse-like line structure
 */
function hasLineStructure(text: string): boolean {
  // Check for line breaks, slashes, or multiple sentences
  const lineBreaks = (text.match(/[\n\r]/g) || []).length;
  const slashes = (text.match(/\//g) || []).length;
  const sentences = text.split(/[.!?]+/).filter(s => s.trim()).length;
  
  return lineBreaks >= 1 || slashes >= 1 || sentences >= 2;
}

/**
 * Calculate the category based on detected features
 */
function categorize(
  text: string,
  hasRhyme: boolean,
  hasAlliteration: boolean,
  hasAssonance: boolean,
  hasMetaphor: boolean,
  hasStructure: boolean
): { category: 'motive' | 'lyrics'; confidence: number } {
  const lower = text.toLowerCase();
  
  // Check for strong motive phrases first - these are definitive
  for (const phrase of STRONG_MOTIVE_PHRASES) {
    if (lower.includes(phrase)) {
      return { category: 'motive', confidence: 0.90 };
    }
  }
  
  // Count motive indicators
  let motiveScore = 0;
  for (const indicator of MOTIVE_INDICATORS) {
    if (lower.includes(indicator)) {
      motiveScore += 2;
    }
  }
  
  // Count lyric indicators
  let lyricScore = 0;
  for (const indicator of LYRIC_INDICATORS) {
    if (lower.includes(indicator)) {
      lyricScore += 1;
    }
  }
  
  // Weight poetry devices heavily toward lyrics
  if (hasRhyme) lyricScore += 5;
  if (hasAlliteration) lyricScore += 2;
  if (hasAssonance) lyricScore += 2;
  if (hasMetaphor) lyricScore += 2;
  if (hasStructure) lyricScore += 3;
  
  // Short, punchy text without explanation words is more likely lyrics
  const wordCount = text.split(/\s+/).length;
  if (wordCount < 20 && motiveScore < 2) {
    lyricScore += 2;
  }
  
  // Questions about concepts are motives
  if (lower.includes('?') && (lower.includes('what if') || lower.includes('how about'))) {
    motiveScore += 3;
  }
  
  const totalScore = motiveScore + lyricScore;
  const isLyrics = lyricScore > motiveScore;
  const confidence = totalScore > 0 
    ? Math.min(0.95, Math.abs(lyricScore - motiveScore) / totalScore + 0.5)
    : 0.5;
  
  return {
    category: isLyrics ? 'lyrics' : 'motive',
    confidence: Math.round(confidence * 100) / 100,
  };
}

/**
 * Main analysis function
 */
function analyzeThought(text: string): AnalysisResult {
  const rhymeResult = detectRhymes(text);
  const alliterationResult = detectAlliteration(text);
  const assonanceResult = detectAssonance(text);
  const metaphorResult = detectMetaphor(text);
  const hasStructure = hasLineStructure(text);
  
  const { category, confidence } = categorize(
    text,
    rhymeResult.hasRhyme,
    alliterationResult.has,
    assonanceResult.has,
    metaphorResult.has,
    hasStructure
  );
  
  // Build poetry devices list
  const poetry_devices: string[] = [];
  const deviceDetails: Record<string, string[]> = {};
  
  if (rhymeResult.hasRhyme) {
    // Determine rhyme type
    const endings = getLineEndings(text);
    if (endings.length >= 2) {
      poetry_devices.push('end rhyme');
      deviceDetails['end rhyme'] = rhymeResult.rhymingWords.slice(0, 4);
    }
    if (rhymeResult.rhymingWords.length > endings.length) {
      poetry_devices.push('internal rhyme');
      deviceDetails['internal rhyme'] = rhymeResult.rhymingWords.slice(0, 4);
    }
  }
  
  if (alliterationResult.has) {
    poetry_devices.push('alliteration');
    deviceDetails['alliteration'] = alliterationResult.examples;
  }
  
  if (assonanceResult.has) {
    poetry_devices.push('assonance');
    deviceDetails['assonance'] = assonanceResult.examples;
  }
  
  if (metaphorResult.has) {
    poetry_devices.push('simile/metaphor');
    deviceDetails['simile/metaphor'] = metaphorResult.examples;
  }
  
  if (hasStructure && category === 'lyrics') {
    poetry_devices.push('verse structure');
  }
  
  return {
    category,
    confidence,
    poetry_devices,
    analysis: {
      hasRhyme: rhymeResult.hasRhyme,
      hasAlliteration: alliterationResult.has,
      hasAssonance: assonanceResult.has,
      hasMetaphor: metaphorResult.has,
      hasLineStructure: hasStructure,
      rhymeDetails: rhymeResult.details,
      deviceDetails,
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text } = body;
    
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'text is required' },
        { status: 400 }
      );
    }
    
    const result = analyzeThought(text);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Analyze thought error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze thought' },
      { status: 500 }
    );
  }
}

