'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createSongFromLyric } from '@/lib/actions';
import { LyricSuggestions } from './LyricSuggestions';

interface CreateSongFromLyricModalProps {
  isOpen: boolean;
  onClose: () => void;
  thoughtId: string;
  lyricText: string;
}

interface GeneratedMetadata {
  title: string;
  mood: string;
  tempo: string;
  tags: string[];
  note: string;
}

export function CreateSongFromLyricModal({
  isOpen,
  onClose,
  thoughtId,
  lyricText,
}: CreateSongFromLyricModalProps) {
  const router = useRouter();
  const [metadata, setMetadata] = useState<GeneratedMetadata | null>(null);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Editable fields
  const [title, setTitle] = useState('');
  const [expandedLyric, setExpandedLyric] = useState(lyricText);

  // Load metadata when modal opens
  useEffect(() => {
    if (isOpen && !metadata) {
      loadMetadata();
    }
  }, [isOpen]);

  // Reset expanded lyric when lyricText changes
  useEffect(() => {
    setExpandedLyric(lyricText);
  }, [lyricText]);

  const loadMetadata = async () => {
    setIsLoadingMetadata(true);
    try {
      const response = await fetch('/api/generate-song-from-lyric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lyricText }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setMetadata(data);
        setTitle(data.title);
      }
    } catch (error) {
      console.error('Failed to generate metadata:', error);
    } finally {
      setIsLoadingMetadata(false);
    }
  };

  const handleSuggestionAccept = (suggestion: string, type: 'continuation' | 'starting') => {
    if (type === 'continuation') {
      setExpandedLyric(prev => prev + '\n' + suggestion);
    } else {
      setExpandedLyric(prev => suggestion + '\n' + prev);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) return;
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      const song = await createSongFromLyric({
        thoughtId,
        lyricText: expandedLyric,
        title: title.trim(),
        mood: metadata?.mood,
        tempo: metadata?.tempo,
        tags: metadata?.tags,
        note: metadata?.note,
      });
      
      onClose();
      router.push(`/songs/${song.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create song');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-card border border-border rounded-xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Create Song from Lyric</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Auto-generated metadata based on your lyric
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm rounded-lg p-3">
              {error}
            </div>
          )}

          {isLoadingMetadata ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <svg className="w-8 h-8 animate-spin text-accent mx-auto mb-2" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <p className="text-sm text-muted-foreground">Analyzing your lyric...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Title */}
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-foreground mb-1.5">
                  Song Title
                </label>
                <input
                  type="text"
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-lg font-semibold"
                  placeholder="Enter song title..."
                />
                {metadata && title !== metadata.title && (
                  <button
                    onClick={() => setTitle(metadata.title)}
                    className="text-xs text-muted-foreground hover:text-accent mt-1"
                  >
                    Reset to suggested: "{metadata.title}"
                  </button>
                )}
              </div>

              {/* Auto-detected metadata */}
              {metadata && (
                <div className="flex flex-wrap gap-2">
                  {metadata.mood && metadata.mood !== 'neutral' && (
                    <span className="text-xs px-2 py-1 rounded-full bg-indigo-900/50 text-indigo-400 border border-indigo-700/50">
                      Mood: {metadata.mood}
                    </span>
                  )}
                  {metadata.tempo && (
                    <span className="text-xs px-2 py-1 rounded-full bg-emerald-900/50 text-emerald-400 border border-emerald-700/50">
                      Tempo: {metadata.tempo}
                    </span>
                  )}
                  {metadata.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2 py-1 rounded-full bg-zinc-700 text-zinc-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Lyric with expansion */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Starting Verse
                </label>
                <textarea
                  value={expandedLyric}
                  onChange={(e) => setExpandedLyric(e.target.value)}
                  rows={5}
                  className="w-full font-mono text-sm"
                  placeholder="Your lyric..."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  This will become the verse draft. You can edit it now or later.
                </p>
              </div>

              {/* Lyric suggestions */}
              <div className="bg-zinc-900/50 rounded-lg p-3 border border-zinc-800">
                <p className="text-xs font-medium text-zinc-400 mb-2 flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Autocomplete suggestions
                </p>
                <LyricSuggestions
                  lyricText={expandedLyric}
                  onAccept={handleSuggestionAccept}
                />
              </div>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 p-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!title.trim() || isSubmitting || isLoadingMetadata}
            className="px-4 py-2 text-sm bg-accent text-black font-medium rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Creating...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
                Create Song
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

