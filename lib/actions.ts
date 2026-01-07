'use server';

import { createServerClient } from './db';
import type {
  Song,
  Thought,
  SongThoughtLink,
  SongWithThoughtCount,
  ThoughtWithSongs,
  CreateSongInput,
  UpdateSongInput,
  CreateThoughtInput,
  UpdateThoughtInput,
} from './types';
import { revalidatePath } from 'next/cache';

// ============================================
// SONGS
// ============================================

export async function getSongs(): Promise<SongWithThoughtCount[]> {
  const supabase = createServerClient();
  
  const { data: songs, error } = await supabase
    .from('songs')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  
  // Get thought counts for each song
  const songsWithCounts = await Promise.all(
    (songs || []).map(async (song) => {
      const { count } = await supabase
        .from('song_thought_links')
        .select('*', { count: 'exact', head: true })
        .eq('song_id', song.id)
        .neq('relation_type', 'rejected');
      
      return { ...song, thought_count: count || 0 };
    })
  );
  
  return songsWithCounts;
}

export async function getSong(id: string): Promise<Song | null> {
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from('songs')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw new Error(error.message);
  }
  
  return data;
}

export async function createSong(input: CreateSongInput): Promise<Song> {
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from('songs')
    .insert({
      title: input.title || 'Untitled',
      note: input.note || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  
  revalidatePath('/');
  return data;
}

export async function updateSong(id: string, input: UpdateSongInput): Promise<Song> {
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from('songs')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  
  revalidatePath('/');
  revalidatePath(`/songs/${id}`);
  return data;
}

export async function deleteSong(id: string): Promise<void> {
  const supabase = createServerClient();
  
  const { error } = await supabase
    .from('songs')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
  
  revalidatePath('/');
}

export interface CreateSongFromLyricInput {
  thoughtId: string;
  lyricText: string;
  title: string;
  mood?: string;
  tempo?: string;
  tags?: string[];
  note?: string;
}

export async function createSongFromLyric(input: CreateSongFromLyricInput): Promise<Song> {
  const supabase = createServerClient();
  
  // Create the song with generated metadata
  const { data: song, error: songError } = await supabase
    .from('songs')
    .insert({
      title: input.title,
      note: input.note || null,
      mood: input.mood || null,
      tempo: input.tempo || null,
      tags: input.tags || [],
      verse_draft: input.lyricText, // Start with the lyric as the verse draft
    })
    .select()
    .single();

  if (songError) throw new Error(songError.message);
  
  // Link the original thought to the song as "used"
  const { error: linkError } = await supabase
    .from('song_thought_links')
    .insert({
      song_id: song.id,
      thought_id: input.thoughtId,
      relation_type: 'used',
    });

  if (linkError) throw new Error(linkError.message);
  
  // Update the thought status to attached
  await supabase
    .from('thoughts')
    .update({ status: 'attached' })
    .eq('id', input.thoughtId);
  
  revalidatePath('/');
  revalidatePath('/thoughts');
  revalidatePath(`/songs/${song.id}`);
  
  return song;
}

// ============================================
// THOUGHTS
// ============================================

export async function getThoughts(filters?: {
  status?: Thought['status'];
  origin?: Thought['origin'];
  search?: string;
}): Promise<ThoughtWithSongs[]> {
  const supabase = createServerClient();
  
  let query = supabase
    .from('thoughts')
    .select('*')
    .order('priority', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }
  
  if (filters?.origin) {
    query = query.eq('origin', filters.origin);
  }
  
  if (filters?.search) {
    query = query.ilike('text', `%${filters.search}%`);
  }

  const { data: thoughts, error } = await query;
  if (error) throw new Error(error.message);
  
  // #region agent log
  const fs = await import('fs');
  fs.appendFileSync('/Users/parthivnair/Documents/CursorProjects/lyric-builder/.cursor/debug.log', JSON.stringify({location:'actions.ts:getThoughts',message:'DB thoughts data',data:{count:thoughts?.length,sample:thoughts?.slice(0,3).map(t=>({id:t.id,category:t.category,text:t.text?.slice(0,30)}))},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'B'})+'\n');
  // #endregion
  
  // Get linked songs for each thought
  const thoughtsWithSongs = await Promise.all(
    (thoughts || []).map(async (thought) => {
      const { data: links } = await supabase
        .from('song_thought_links')
        .select('relation_type, songs(id, title)')
        .eq('thought_id', thought.id);
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const linked_songs = (links || []).map((link: any) => ({
        id: link.songs?.id || '',
        title: link.songs?.title || '',
        relation_type: link.relation_type,
      })).filter((s: { id: string }) => s.id);
      
      return { ...thought, linked_songs };
    })
  );
  
  return thoughtsWithSongs;
}

export async function getThought(id: string): Promise<Thought | null> {
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from('thoughts')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(error.message);
  }
  
  return data;
}

export async function getRecentThoughts(limit: number = 10): Promise<Thought[]> {
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from('thoughts')
    .select('*')
    .in('status', ['raw', 'suggested'])
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createThought(input: CreateThoughtInput): Promise<Thought> {
  const supabase = createServerClient();
  
  const origin = input.songId ? 'song_scoped' : (input.origin || 'general');
  const status = input.songId ? 'attached' : 'raw';
  
  const { data: thought, error } = await supabase
    .from('thoughts')
    .insert({
      text: input.text,
      origin,
      status,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  
  // If songId provided, create link
  if (input.songId) {
    await supabase
      .from('song_thought_links')
      .insert({
        song_id: input.songId,
        thought_id: thought.id,
        relation_type: 'candidate',
      });
  }
  
  revalidatePath('/');
  revalidatePath('/thoughts');
  if (input.songId) {
    revalidatePath(`/songs/${input.songId}`);
  }
  
  return thought;
}

export async function updateThought(id: string, input: UpdateThoughtInput): Promise<Thought> {
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from('thoughts')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  
  revalidatePath('/');
  revalidatePath('/thoughts');
  return data;
}

export async function archiveThought(id: string): Promise<void> {
  const supabase = createServerClient();
  
  const { error } = await supabase
    .from('thoughts')
    .update({ status: 'archived' })
    .eq('id', id);

  if (error) throw new Error(error.message);
  
  revalidatePath('/');
  revalidatePath('/thoughts');
}

export async function updateThoughtAnalysis(
  id: string,
  category: 'motive' | 'lyrics',
  poetry_devices: string[]
): Promise<Thought> {
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from('thoughts')
    .update({
      category,
      poetry_devices,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  
  revalidatePath('/');
  revalidatePath('/thoughts');
  return data;
}

// ============================================
// SONG-THOUGHT LINKS
// ============================================

export async function getSongThoughts(songId: string): Promise<(Thought & { link: SongThoughtLink })[]> {
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from('song_thought_links')
    .select('*, thoughts(*)')
    .eq('song_id', songId)
    .neq('relation_type', 'rejected');

  if (error) throw new Error(error.message);
  
  return (data || []).map((item: { thoughts: Thought } & SongThoughtLink) => ({
    ...item.thoughts,
    link: {
      id: item.id,
      song_id: item.song_id,
      thought_id: item.thought_id,
      relation_type: item.relation_type,
      created_at: item.created_at,
    },
  }));
}

export async function linkThoughtToSongs(
  thoughtId: string,
  songIds: string[],
  relationType: SongThoughtLink['relation_type'] = 'candidate'
): Promise<void> {
  const supabase = createServerClient();
  
  const links = songIds.map((songId) => ({
    song_id: songId,
    thought_id: thoughtId,
    relation_type: relationType,
  }));

  const { error } = await supabase
    .from('song_thought_links')
    .upsert(links, { onConflict: 'song_id,thought_id' });

  if (error) throw new Error(error.message);
  
  // Update thought status to suggested
  await supabase
    .from('thoughts')
    .update({ status: 'suggested' })
    .eq('id', thoughtId);
  
  revalidatePath('/');
  revalidatePath('/thoughts');
  songIds.forEach((id) => revalidatePath(`/songs/${id}`));
}

export async function updateLinkRelation(
  linkId: string,
  relationType: SongThoughtLink['relation_type']
): Promise<void> {
  const supabase = createServerClient();
  
  // Get the link first to know what paths to revalidate
  const { data: link } = await supabase
    .from('song_thought_links')
    .select('song_id, thought_id')
    .eq('id', linkId)
    .single();

  const { error } = await supabase
    .from('song_thought_links')
    .update({ relation_type: relationType })
    .eq('id', linkId);

  if (error) throw new Error(error.message);
  
  // If marking as used or attached, update thought status
  if (relationType === 'used') {
    await supabase
      .from('thoughts')
      .update({ status: 'attached' })
      .eq('id', link?.thought_id);
  }
  
  revalidatePath('/');
  revalidatePath('/thoughts');
  if (link?.song_id) {
    revalidatePath(`/songs/${link.song_id}`);
  }
}

export async function removeLinkFromSong(thoughtId: string, songId: string): Promise<void> {
  const supabase = createServerClient();
  
  const { error } = await supabase
    .from('song_thought_links')
    .delete()
    .eq('thought_id', thoughtId)
    .eq('song_id', songId);

  if (error) throw new Error(error.message);
  
  revalidatePath('/');
  revalidatePath('/thoughts');
  revalidatePath(`/songs/${songId}`);
}

// ============================================
// SUGGESTIONS (for recommendation panel)
// ============================================

export async function getSuggestedThoughtsForSong(songId: string): Promise<Thought[]> {
  const supabase = createServerClient();
  
  // Get thoughts that are:
  // 1. Already linked as candidates, OR
  // 2. General/raw thoughts with high priority
  
  // First get already linked thoughts
  const { data: linkedIds } = await supabase
    .from('song_thought_links')
    .select('thought_id')
    .eq('song_id', songId);
  
  const linkedThoughtIds = (linkedIds || []).map((l: { thought_id: string }) => l.thought_id);
  
  // Get high-priority general thoughts not yet linked
  let query = supabase
    .from('thoughts')
    .select('*')
    .in('status', ['raw', 'suggested'])
    .order('priority', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(10);
  
  if (linkedThoughtIds.length > 0) {
    query = query.not('id', 'in', `(${linkedThoughtIds.join(',')})`);
  }
  
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  
  return data || [];
}

