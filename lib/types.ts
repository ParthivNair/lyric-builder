// Database types for Rap Builder

export interface Song {
  id: string;
  title: string;
  note: string | null;
  status: 'draft' | 'in_progress' | 'finished';
  mood: string | null;
  tempo: string | null;
  tags: string[];
  verse_draft: string | null;
  created_at: string;
  updated_at: string;
}

export interface Thought {
  id: string;
  text: string;
  origin: 'general' | 'song_scoped';
  status: 'raw' | 'suggested' | 'attached' | 'archived';
  category: 'unanalyzed' | 'motive' | 'lyrics';
  poetry_devices: string[];
  topics: string[];
  priority: number;
  created_at: string;
  updated_at: string;
}

export interface ThoughtAnalysis {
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

export interface SongThoughtLink {
  id: string;
  song_id: string;
  thought_id: string;
  relation_type: 'candidate' | 'used' | 'rejected';
  created_at: string;
}

// Extended types with relations
export interface ThoughtWithLinks extends Thought {
  song_thought_links?: (SongThoughtLink & { songs?: Song })[];
}

export interface SongWithThoughtCount extends Song {
  thought_count?: number;
}

export interface ThoughtWithSongs extends Thought {
  linked_songs?: { id: string; title: string; relation_type: string }[];
}

// API types
export interface RecommendedSong {
  id: string;
  title: string;
  reason: string;
  score: number;
}

export interface RecommendSongsResponse {
  songs: RecommendedSong[];
}

// Form types
export interface CreateSongInput {
  title: string;
  note?: string;
}

export interface UpdateSongInput {
  title?: string;
  note?: string;
  status?: Song['status'];
  mood?: string;
  tempo?: string;
  tags?: string[];
  verse_draft?: string;
}

export interface CreateThoughtInput {
  text: string;
  origin?: Thought['origin'];
  songId?: string; // If provided, creates a link
}

export interface UpdateThoughtInput {
  text?: string;
  status?: Thought['status'];
  category?: Thought['category'];
  poetry_devices?: string[];
  topics?: string[];
  priority?: number;
}

