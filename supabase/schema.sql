-- Rap Builder Schema
-- Run this SQL in your Supabase SQL Editor to create the necessary tables

-- Enable UUID extension (usually already enabled in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- SONGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS songs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    note TEXT NULL,                          -- initial brain dump / description
    status TEXT NOT NULL DEFAULT 'draft',    -- 'draft', 'in_progress', 'finished'
    mood TEXT NULL,                          -- optional: "angry", "nostalgic", etc.
    tempo TEXT NULL,                         -- free-form field for tempo notes
    tags TEXT[] DEFAULT '{}',                -- array of generic tags
    verse_draft TEXT NULL,                   -- draft verse content
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- THOUGHTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS thoughts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    text TEXT NOT NULL,                      -- raw idea
    origin TEXT NOT NULL DEFAULT 'general',  -- 'general' or 'song_scoped'
    status TEXT NOT NULL DEFAULT 'raw',      -- 'raw', 'suggested', 'attached', 'archived'
    category TEXT NOT NULL DEFAULT 'unanalyzed', -- 'unanalyzed', 'motive' (conceptual), 'lyrics' (poetic)
    poetry_devices TEXT[] DEFAULT '{}',      -- e.g. ['alliteration','internal rhyme','end rhyme']
    topics TEXT[] DEFAULT '{}',              -- e.g. ['betrayal','money','loyalty']
    priority INTEGER NOT NULL DEFAULT 0,     -- higher priority thoughts surfaced first
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- SONG_THOUGHT_LINKS TABLE (junction table)
-- ============================================
CREATE TABLE IF NOT EXISTS song_thought_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    song_id UUID NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
    thought_id UUID NOT NULL REFERENCES thoughts(id) ON DELETE CASCADE,
    relation_type TEXT NOT NULL DEFAULT 'candidate',  -- 'candidate', 'used', 'rejected'
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    
    -- Prevent duplicate links between same song and thought
    UNIQUE(song_id, thought_id)
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_thoughts_status_created 
    ON thoughts(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_song_thought_links_song_id 
    ON song_thought_links(song_id);

CREATE INDEX IF NOT EXISTS idx_song_thought_links_thought_id 
    ON song_thought_links(thought_id);

CREATE INDEX IF NOT EXISTS idx_songs_updated_at 
    ON songs(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_thoughts_priority 
    ON thoughts(priority DESC);

-- ============================================
-- AUTO-UPDATE updated_at TRIGGER FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TRIGGERS FOR AUTO-UPDATE
-- ============================================
DROP TRIGGER IF EXISTS songs_updated_at ON songs;
CREATE TRIGGER songs_updated_at
    BEFORE UPDATE ON songs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS thoughts_updated_at ON thoughts;
CREATE TRIGGER thoughts_updated_at
    BEFORE UPDATE ON thoughts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

