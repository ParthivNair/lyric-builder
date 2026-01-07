import { NextRequest, NextResponse } from 'next/server';

/**
 * Lyric Suggestion API
 * 
 * Generates continuation and starting point suggestions for lyrics.
 * 
 * TODO: Replace with AI (GPT-4/Claude) for intelligent suggestions:
 * - Context-aware continuations
 * - Rhyme scheme preservation
 * - Style matching
 * - Multiple creative variations
 */

interface LyricSuggestion {
  text: string;
  type: 'continuation' | 'starting';
  confidence: number;
}

// Rhyme dictionary for common endings
const RHYME_BANK: Record<string, string[]> = {
  'ight': ['night', 'right', 'fight', 'sight', 'light', 'tight', 'might', 'flight', 'height', 'bright'],
  'ay': ['way', 'day', 'say', 'play', 'stay', 'pay', 'sway', 'pray', 'grey', 'lay'],
  'ow': ['know', 'flow', 'show', 'go', 'low', 'grow', 'throw', 'blow', 'glow', 'slow'],
  'ine': ['time', 'mine', 'line', 'shine', 'fine', 'grind', 'mind', 'climb', 'rhyme', 'prime'],
  'ack': ['back', 'track', 'stack', 'crack', 'black', 'attack', 'pack', 'lack', 'smack', 'whack'],
  'ame': ['game', 'name', 'fame', 'same', 'flame', 'blame', 'claim', 'shame', 'frame', 'came'],
  'eal': ['real', 'deal', 'feel', 'steal', 'heal', 'reveal', 'appeal', 'meal', 'seal', 'wheel'],
  'ound': ['sound', 'ground', 'round', 'found', 'bound', 'pound', 'around', 'down', 'crown', 'town'],
  'eep': ['deep', 'keep', 'sleep', 'creep', 'steep', 'sweep', 'leap', 'cheap', 'heap', 'reap'],
  'ove': ['love', 'above', 'shove', 'dove', 'glove'],
  'oney': ['money', 'honey', 'funny', 'sunny', 'bunny'],
  'ash': ['cash', 'flash', 'trash', 'stash', 'crash', 'dash', 'smash', 'splash', 'bash', 'clash'],
  'ick': ['sick', 'quick', 'trick', 'stick', 'pick', 'kick', 'thick', 'click', 'brick', 'slick'],
  'op': ['top', 'drop', 'stop', 'pop', 'hop', 'shop', 'crop', 'chop', 'cop', 'flop'],
  'ess': ['stress', 'bless', 'less', 'mess', 'press', 'guess', 'dress', 'chess', 'success', 'confess'],
  'ife': ['life', 'wife', 'strife', 'knife', 'rife'],
  'eak': ['weak', 'speak', 'peak', 'sneak', 'freak', 'leak', 'seek', 'creek', 'sleek', 'streak'],
};

// Common continuation patterns
const CONTINUATION_TEMPLATES = [
  { pattern: /never ([\w]+)/i, templates: ['Always knew I\'d {verb} one day', 'They said I couldn\'t {verb}, look at me now'] },
  { pattern: /from the ([\w]+)/i, templates: ['To the top, ain\'t no stopping', 'Now I\'m living like a king'] },
  { pattern: /they ([\w]+)/i, templates: ['But I keep pushing through', 'Watch me prove them wrong'] },
  { pattern: /i ([\w]+)/i, templates: ['And I ain\'t gonna stop', 'That\'s just how I roll'] },
  { pattern: /my ([\w]+)/i, templates: ['It\'s all I got left', 'And it keeps me going'] },
];

// Starting point templates (what could come before)
const STARTING_TEMPLATES = [
  { pattern: /now/i, templates: ['Started from nothing,', 'Back in the day,', 'Used to dream big,'] },
  { pattern: /but/i, templates: ['They tried to hold me down,', 'Life threw its worst at me,', 'Faced every obstacle,'] },
  { pattern: /i\'m/i, templates: ['After all I\'ve been through,', 'Look at where I came from,', 'They didn\'t believe,'] },
  { pattern: /got/i, templates: ['Worked for everything,', 'Earned every single thing,', 'Nobody gave me nothing,'] },
];

/**
 * Get the rhyme ending of a word
 */
function getRhymeEnding(word: string): string | null {
  const lower = word.toLowerCase().replace(/[^a-z]/g, '');
  
  for (const ending of Object.keys(RHYME_BANK)) {
    if (lower.endsWith(ending)) {
      return ending;
    }
  }
  
  // Check for 2-3 letter endings
  if (lower.length >= 2) {
    return lower.slice(-2);
  }
  
  return null;
}

/**
 * Find rhyming words for a given ending
 */
function findRhymes(ending: string): string[] {
  if (RHYME_BANK[ending]) {
    return RHYME_BANK[ending];
  }
  
  // Look for partial matches
  for (const [key, rhymes] of Object.entries(RHYME_BANK)) {
    if (key.includes(ending) || ending.includes(key)) {
      return rhymes;
    }
  }
  
  return [];
}

/**
 * Get the last word of a line
 */
function getLastWord(text: string): string {
  const lines = text.split(/[\/\n\r.!?]+/).filter(l => l.trim());
  const lastLine = lines[lines.length - 1] || text;
  const words = lastLine.trim().split(/\s+/);
  return words[words.length - 1]?.replace(/[^a-zA-Z]/g, '') || '';
}

/**
 * Get the first word of a line
 */
function getFirstWord(text: string): string {
  const lines = text.split(/[\/\n\r.!?]+/).filter(l => l.trim());
  const firstLine = lines[0] || text;
  const words = firstLine.trim().split(/\s+/);
  return words[0]?.replace(/[^a-zA-Z]/g, '') || '';
}

/**
 * Generate continuation suggestions
 */
function generateContinuations(text: string): LyricSuggestion[] {
  const suggestions: LyricSuggestion[] = [];
  const lastWord = getLastWord(text);
  const ending = getRhymeEnding(lastWord);
  
  // Strategy 1: Rhyme-based continuation
  if (ending) {
    const rhymes = findRhymes(ending);
    if (rhymes.length > 0) {
      // Pick a random rhyming word and build a line
      const rhyme = rhymes[Math.floor(Math.random() * rhymes.length)];
      const templates = [
        `And that's just how I ${rhyme}`,
        `You know I keep it ${rhyme}`,
        `Watch me make it ${rhyme}`,
        `Living life so ${rhyme}`,
        `Got 'em feeling ${rhyme}`,
      ];
      const template = templates[Math.floor(Math.random() * templates.length)];
      suggestions.push({
        text: template,
        type: 'continuation',
        confidence: 0.7,
      });
    }
  }
  
  // Strategy 2: Pattern-based continuation
  const lower = text.toLowerCase();
  for (const { pattern, templates } of CONTINUATION_TEMPLATES) {
    if (pattern.test(lower)) {
      const template = templates[Math.floor(Math.random() * templates.length)];
      suggestions.push({
        text: template,
        type: 'continuation',
        confidence: 0.6,
      });
      break;
    }
  }
  
  // Strategy 3: Generic but contextual
  const contextualContinuations = [
    'And I ain\'t looking back',
    'That\'s on everything I love',
    'Watch how I move',
    'They know what it is',
    'Can\'t nobody tell me different',
    'I said what I said',
    'Facts over feelings',
    'Real recognize real',
  ];
  
  suggestions.push({
    text: contextualContinuations[Math.floor(Math.random() * contextualContinuations.length)],
    type: 'continuation',
    confidence: 0.5,
  });
  
  return suggestions.slice(0, 3); // Return max 3 suggestions
}

/**
 * Generate starting point suggestions
 */
function generateStartingPoints(text: string): LyricSuggestion[] {
  const suggestions: LyricSuggestion[] = [];
  const lower = text.toLowerCase();
  
  // Strategy 1: Pattern-based starters
  for (const { pattern, templates } of STARTING_TEMPLATES) {
    if (pattern.test(lower)) {
      const template = templates[Math.floor(Math.random() * templates.length)];
      suggestions.push({
        text: template,
        type: 'starting',
        confidence: 0.6,
      });
      break;
    }
  }
  
  // Strategy 2: Generic but fitting starters
  const genericStarters = [
    'Look,',
    'Ayo,',
    'Check it,',
    'Real talk,',
    'Listen up,',
    'Let me tell you something,',
    'They don\'t understand,',
    'I been through it all,',
    'From day one,',
    'In the trenches,',
  ];
  
  suggestions.push({
    text: genericStarters[Math.floor(Math.random() * genericStarters.length)],
    type: 'starting',
    confidence: 0.5,
  });
  
  // Strategy 3: Thematic starters based on content
  if (lower.includes('money') || lower.includes('cash') || lower.includes('rich')) {
    suggestions.push({
      text: 'Started with nothing in my pocket,',
      type: 'starting',
      confidence: 0.65,
    });
  } else if (lower.includes('love') || lower.includes('heart')) {
    suggestions.push({
      text: 'Ever since I met you,',
      type: 'starting',
      confidence: 0.65,
    });
  } else if (lower.includes('hate') || lower.includes('fake')) {
    suggestions.push({
      text: 'Surrounded by snakes,',
      type: 'starting',
      confidence: 0.65,
    });
  } else if (lower.includes('grind') || lower.includes('hustle')) {
    suggestions.push({
      text: 'Early mornings, late nights,',
      type: 'starting',
      confidence: 0.65,
    });
  }
  
  return suggestions.slice(0, 2); // Return max 2 starting suggestions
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
    
    const continuations = generateContinuations(lyricText);
    const startingPoints = generateStartingPoints(lyricText);
    
    return NextResponse.json({
      continuations,
      startingPoints,
    });
  } catch (error) {
    console.error('Suggest lyrics error:', error);
    return NextResponse.json(
      { error: 'Failed to generate suggestions' },
      { status: 500 }
    );
  }
}

